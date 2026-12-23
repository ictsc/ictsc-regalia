package github

import (
	"bytes"
	"image"
	"image/png"
	"strings"
	"testing"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

func testPNG(t *testing.T, width, height int) []byte {
	t.Helper()
	var buffer bytes.Buffer
	if err := png.Encode(&buffer, image.NewGray(image.Rect(0, 0, width, height))); err != nil {
		t.Fatal(err)
	}
	return buffer.Bytes()
}

func TestParseFigureField(t *testing.T) {
	field, err := parseFigureField("6x12")
	if err != nil {
		t.Fatal(err)
	}
	if width, height := field.size(); width != 696 || height != 384 {
		t.Fatalf("6x12 = %dx%d, want 696x384", width, height)
	}
	for _, text := range []string{"5x12", "6x0", "6x49", "6 x 12", "wide"} {
		if _, err := parseFigureField(text); err == nil {
			t.Errorf("%q must be rejected", text)
		}
	}
}

func TestMarkdownFigures(t *testing.T) {
	markdown := strings.Join([]string{
		`![network](/images/net.png "6x12") and ![logo][logo]`,
		"`![not an image](/images/code.png)`",
		"```bash",
		`![inside code](/images/code.png)`,
		"```",
		"```mermaid 4x8",
		"graph LR; a-->b",
		"```",
		"~~~mermaid",
		"graph LR; c-->d",
		"~~~",
		`[logo]: /images/logo.png "2x4"`,
	}, "\n")
	images, diagrams := markdownFigures(markdown)
	if len(images) != 2 || images[0] != (figureReference{"/images/net.png", "6x12"}) || images[1] != (figureReference{"/images/logo.png", "2x4"}) {
		t.Fatalf("images = %#v", images)
	}
	if len(diagrams) != 2 || diagrams[0] != "4x8" || diagrams[1] != "" {
		t.Fatalf("diagrams = %#v", diagrams)
	}
}

func TestValidateFigures(t *testing.T) {
	assets := []core.ContentAsset{
		{Name: "exact.png", ContentType: "image/png", Data: testPNG(t, 696, 384)},
		{Name: "double.png", ContentType: "image/png", Data: testPNG(t, 1392, 768)},
		{Name: "off.png", ContentType: "image/png", Data: testPNG(t, 1400, 768)},
		{Name: "unused.png", ContentType: "image/png", Data: []byte("not checked")},
	}
	manifest := func(body string) core.Manifest {
		return core.Manifest{Problems: []core.Problem{{Code: "A01", Body: body}}}
	}
	for _, body := range []string{
		`![a](/images/exact.png "6x12")`,
		`![a](/images/double.png "6x12")`,
		"```mermaid\ngraph LR; a-->b\n```",
		"```mermaid 3x6\ngraph LR; a-->b\n```",
	} {
		if err := validateFigures(manifest(body), assets); err != nil {
			t.Errorf("%q: %v", body, err)
		}
	}
	for body, want := range map[string]string{
		`![a](/images/exact.png)`:              "declare its field",
		`![a](/images/exact.png "7x12")`:       "2, 3, 4, 6, 8 or 12 columns",
		`![a](/images/off.png "6x12")`:         "whole multiple of 696x384 px, such as 1392x768",
		`![a](/images/exact.png "6x9")`:        "field 6x9",
		`![a](/images/missing.png "6x12")`:     "is not in images/",
		"```mermaid 5x5\ngraph LR; a-->b\n```": "mermaid block",
	} {
		err := validateFigures(manifest(body), assets)
		if err == nil || !strings.Contains(err.Error(), want) {
			t.Errorf("%q: error = %v, want %q", body, err, want)
		}
	}
}

func TestWebPSize(t *testing.T) {
	// A VP8L (lossless) header for a 3x2 image.
	bits := uint32(3-1) | uint32(2-1)<<14
	data := append([]byte("RIFF\x00\x00\x00\x00WEBPVP8L\x00\x00\x00\x00\x2f"),
		byte(bits), byte(bits>>8), byte(bits>>16), byte(bits>>24))
	data = append(data, make([]byte, 16)...)
	width, height, err := webpSize(data)
	if err != nil || width != 3 || height != 2 {
		t.Fatalf("size = %dx%d, %v", width, height, err)
	}
}
