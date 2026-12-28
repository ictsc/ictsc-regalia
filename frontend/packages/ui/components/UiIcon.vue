<script setup lang="ts">
defineProps<{
  name:
    | "file-plus"
    | "close"
    | "download"
    | "pencil"
    | "eye"
    | "arrow-right"
    | "bell"
    | "gear"
    | "problems"
    | "ranking"
    | "guide";
}>();
</script>
<template>
  <svg
    class="ui-icon"
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    xmlns="http://www.w3.org/2000/svg"
  >
    <template v-if="name === 'file-plus'">
      <path
        d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"
      />
      <path d="M14 3v5h5M12 11v6M9 14h6" />
    </template>
    <path v-else-if="name === 'close'" d="M6 6l12 12M18 6L6 18" />
    <path v-else-if="name === 'arrow-right'" d="M5 12h14M13 6l6 6-6 6" />
    <path
      v-else-if="name === 'problems'"
      d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7zM14 2v5h6M16 13H8M16 17H8"
    />
    <path
      v-else-if="name === 'ranking'"
      d="M9 21V4h6v17M3 21v-9h6M15 14h6v7M2 21h20"
    />
    <path
      v-else-if="name === 'guide'"
      d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"
    />
    <template v-else-if="name === 'bell'">
      <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 21h4" />
    </template>
    <template v-else-if="name === 'gear'">
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path
        d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"
      />
    </template>
    <template v-else-if="name === 'pencil'">
      <path d="M15.5 4.5l4 4L9 19H5v-4z" />
      <path d="M13 7l4 4" />
    </template>
    <template v-else-if="name === 'eye'">
      <path
        d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"
      />
      <circle cx="12" cy="12" r="3" />
    </template>
    <template v-else>
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
      <path d="M5 19h14" />
    </template>
  </svg>
</template>
<style scoped>
.ui-icon {
  width: 18px;
  height: 18px;
  flex: none;
}
</style>
