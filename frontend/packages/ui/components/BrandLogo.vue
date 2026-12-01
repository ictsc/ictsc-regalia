<script setup lang="ts">
import logoForLightTheme from "../assets/ictsc2026-logo-light.svg";
import logoForDarkTheme from "../assets/ictsc2026-logo-dark.svg";
</script>

<template>
  <!-- Both images are rendered; styles.css shows the one matching data-theme
       so the logo never flashes the wrong colour before scripts run. -->
  <span class="brand-logo" aria-hidden="true">
    <img
      class="brand-logo-image brand-logo-for-light"
      :src="logoForLightTheme"
      alt=""
      width="1960"
      height="524"
    />
    <img
      class="brand-logo-image brand-logo-for-dark"
      :src="logoForDarkTheme"
      alt=""
      width="1960"
      height="524"
    />
  </span>
</template>
