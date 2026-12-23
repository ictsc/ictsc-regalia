package github

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"image"
	_ "image/gif" // registers the decoders image.DecodeConfig uses
	_ "image/jpeg"
	_ "image/png"
	"regexp"
	"strconv"
	"strings"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

// Images and Mermaid diagrams sit in fields of the contestant site's grid,
// declared in the Markdown as "<columns>x<lines>": the title of an image
// (![alt](/images/net.png "6x12")) or the info string of a diagram
// (```mermaid 6x12). A field is that many 96px columns with their 24px
// gutters wide and that many 32px text lines high. An image must be exactly
// a whole multiple of its field's size, so its ratio is the field's; a
// diagram is drawn to fit its field, and may leave the field out.

const (
	figureColumnWidth = 96
	figureGutterWidth = 24
	figureLineHeight  = 32
	maxFigureLines    = 48
)

var figureColumns = []int{2, 3, 4, 6, 8, 12}

type figureField struct{ Columns, Lines int }

func (f figureField) size() (width, height int) {
	return f.Columns*figureColumnWidth + (f.Columns-1)*figureGutterWidth, f.Lines * figureLineHeight
}

func (f figureField) String() string { return fmt.Sprintf("%dx%d", f.Columns, f.Lines) }

var fieldPattern = regexp.MustCompile(`^([0-9]{1,2})x([0-9]{1,2})$`)

func parseFigureField(text string) (figureField, error) {
	match := fieldPattern.FindStringSubmatch(text)
	if match == nil {
		return figureField{}, fmt.Errorf("%q is not a field like \"6x12\" (columns x lines)", text)
	}
	columns, _ := strconv.Atoi(match[1])
	lines, _ := strconv.Atoi(match[2])
	valid := false
	for _, allowed := range figureColumns {
		valid = valid || columns == allowed
	}
	if !valid {
		return figureField{}, fmt.Errorf("field %q must be 2, 3, 4, 6, 8 or 12 columns wide", text)
	}
	if lines < 1 || lines > maxFigureLines {
		return figureField{}, fmt.Errorf("field %q must be 1 to %d lines high", text, maxFigureLines)
	}
	return figureField{Columns: columns, Lines: lines}, nil
}

var (
	fencePattern = regexp.MustCompile("^ {0,3}(`{3,}|~{3,})(.*)$")
	// Inline images, and link reference definitions that an image may use.
	imagePattern     = regexp.MustCompile(`!\[[^\]]*\]\(\s*<?([^\s)>]+)>?(?:\s+"([^"]*)")?\s*\)`)
	definitionLine   = regexp.MustCompile(`^ {0,3}\[([^\]]+)\]:\s*<?(\S+?)>?(?:\s+"([^"]*)")?\s*$`)
	referenceImage   = regexp.MustCompile(`!\[([^\]]*)\]\[([^\]]*)\]`)
	inlineCodeSpan   = regexp.MustCompile("`[^`]*`")
	imageAssetPrefix = "/images/"
)

type figureReference struct {
	Source string
	Title  string
}

// markdownFigures lists the images and the Mermaid field declarations of a
// Markdown document. Code blocks and code spans are skipped, except for the
// info string of a mermaid block.
func markdownFigures(markdown string) (images []figureReference, diagrams []string) {
	var text strings.Builder
	definitions := map[string]figureReference{}
	fence := ""
	for _, line := range strings.Split(markdown, "\n") {
		if match := fencePattern.FindStringSubmatch(line); match != nil {
			if fence == "" {
				fence = match[1]
				info := strings.Fields(match[2])
				if len(info) > 0 && strings.EqualFold(info[0], "mermaid") {
					field := ""
					if len(info) > 1 {
						field = info[1]
					}
					diagrams = append(diagrams, field)
				}
				continue
			}
			if strings.HasPrefix(strings.TrimSpace(match[1]), string(fence[0])) && len(match[1]) >= len(fence) && strings.TrimSpace(match[2]) == "" {
				fence = ""
				continue
			}
		}
		if fence != "" {
			continue
		}
		if match := definitionLine.FindStringSubmatch(line); match != nil {
			definitions[strings.ToLower(match[1])] = figureReference{Source: match[2], Title: match[3]}
			continue
		}
		text.WriteString(inlineCodeSpan.ReplaceAllString(line, ""))
		text.WriteString("\n")
	}
	body := text.String()
	for _, match := range imagePattern.FindAllStringSubmatch(body, -1) {
		images = append(images, figureReference{Source: match[1], Title: match[2]})
	}
	for _, match := range referenceImage.FindAllStringSubmatch(body, -1) {
		label := match[2]
		if label == "" {
			label = match[1]
		}
		if definition, ok := definitions[strings.ToLower(label)]; ok {
			images = append(images, definition)
		}
	}
	return images, diagrams
}

// imageSize reads an image's pixel size without decoding its pixels.
func imageSize(asset core.ContentAsset) (width, height int, err error) {
	if asset.ContentType == "image/webp" {
		return webpSize(asset.Data)
	}
	config, _, err := image.DecodeConfig(bytes.NewReader(asset.Data))
	if err != nil {
		return 0, 0, err
	}
	return config.Width, config.Height, nil
}

// webpSize reads the canvas size from a WebP header (lossy, lossless or
// extended), which the standard library cannot decode.
func webpSize(data []byte) (int, int, error) {
	if len(data) < 30 || string(data[0:4]) != "RIFF" || string(data[8:12]) != "WEBP" {
		return 0, 0, fmt.Errorf("not a WebP file")
	}
	chunk := data[12:]
	switch string(chunk[0:4]) {
	case "VP8 ":
		if chunk[11] != 0x9d || chunk[12] != 0x01 || chunk[13] != 0x2a {
			return 0, 0, fmt.Errorf("invalid VP8 frame")
		}
		return int(binary.LittleEndian.Uint16(chunk[14:16]) & 0x3fff), int(binary.LittleEndian.Uint16(chunk[16:18]) & 0x3fff), nil
	case "VP8L":
		if chunk[8] != 0x2f {
			return 0, 0, fmt.Errorf("invalid VP8L frame")
		}
		bits := binary.LittleEndian.Uint32(chunk[9:13])
		return int(bits&0x3fff) + 1, int((bits>>14)&0x3fff) + 1, nil
	case "VP8X":
		width := int(chunk[12]) | int(chunk[13])<<8 | int(chunk[14])<<16
		height := int(chunk[15]) | int(chunk[16])<<8 | int(chunk[17])<<16
		return width + 1, height + 1, nil
	}
	return 0, 0, fmt.Errorf("unknown WebP chunk %q", chunk[0:4])
}

// validateFigures checks every image and diagram field in the published
// Markdown: each image declares a field and is a whole multiple of its size,
// and each declared diagram field is valid.
func validateFigures(manifest core.Manifest, assets []core.ContentAsset) error {
	byName := make(map[string]core.ContentAsset, len(assets))
	for _, asset := range assets {
		byName[asset.Name] = asset
	}
	documents := []struct{ name, markdown string }{{"rule.md", manifest.RuleMarkdown}}
	for _, problem := range manifest.Problems {
		documents = append(documents,
			struct{ name, markdown string }{"problem " + problem.Code, problem.Body},
			struct{ name, markdown string }{"explanation of " + problem.Code, problem.Explanation})
	}
	for _, announcement := range manifest.Announcements {
		documents = append(documents, struct{ name, markdown string }{"notice " + announcement.Slug, announcement.Markdown})
	}
	for _, document := range documents {
		images, diagrams := markdownFigures(document.markdown)
		for _, field := range diagrams {
			if field == "" {
				continue
			}
			if _, err := parseFigureField(field); err != nil {
				return invalidManifest("%s: mermaid block: %v", document.name, err)
			}
		}
		for _, reference := range images {
			if err := validateImage(reference, byName); err != nil {
				return invalidManifest("%s: image %s: %v", document.name, reference.Source, err)
			}
		}
	}
	return nil
}

func validateImage(reference figureReference, assets map[string]core.ContentAsset) error {
	if reference.Title == "" {
		return fmt.Errorf("declare its field in the title, e.g. ![alt](%s \"6x12\") for 6 columns by 12 lines", reference.Source)
	}
	field, err := parseFigureField(reference.Title)
	if err != nil {
		return err
	}
	if !strings.HasPrefix(reference.Source, imageAssetPrefix) {
		return nil // only images in the repository can be measured
	}
	asset, ok := assets[strings.TrimPrefix(reference.Source, imageAssetPrefix)]
	if !ok {
		return fmt.Errorf("is not in images/")
	}
	width, height, err := imageSize(asset)
	if err != nil {
		return fmt.Errorf("cannot be read: %v", err)
	}
	fieldWidth, fieldHeight := field.size()
	scale := width / fieldWidth
	if scale < 1 || width != scale*fieldWidth || height != scale*fieldHeight {
		return fmt.Errorf("is %dx%d px; field %s needs a whole multiple of %dx%d px, such as %dx%d",
			width, height, field, fieldWidth, fieldHeight, 2*fieldWidth, 2*fieldHeight)
	}
	return nil
}
