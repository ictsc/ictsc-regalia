<script setup lang="ts">
import { onStreamRefused, STREAM_REFUSED_MESSAGE } from "@ictsc/api";
import AdminHeader from "~/components/layout/AdminHeader.vue";
import AdminNav from "~/components/layout/AdminNav.vue";
import AdminPage from "~/components/layout/AdminPage.vue";
const { viewer, refresh, signOut } = useAdminSession();
const route = useRoute();
const error = ref<unknown>();
async function load() {
  try {
    await refresh();
    error.value = undefined;
  } catch (e) {
    error.value = e;
  }
}
await load();
async function logout() {
  try {
    await signOut();
  } catch (e) {
    error.value = e;
  }
}
const streamRefused = ref(false);
let stopWatchingStreams: (() => void) | undefined;
onMounted(() => {
  stopWatchingStreams = onStreamRefused((refused) => {
    streamRefused.value = refused;
  });
});
onUnmounted(() => stopWatchingStreams?.());
</script>
<template>
  <div class="admin-app">
    <AdminHeader
      :signed-in="viewer?.state !== 'ANONYMOUS'"
      :display-name="
        viewer?.state === 'ADMIN'
          ? viewer.admin.discord.display_name
          : undefined
      "
      @logout="logout"
    />
    <p v-if="streamRefused" role="status" class="state-message error-message">
      {{ STREAM_REFUSED_MESSAGE }}
    </p>
    <RequestState :error="error" @retry="load"
      ><main v-if="viewer?.state === 'ANONYMOUS'" class="workspace admin-login">
        <AdminPage
          title="ICTSC Admin"
          lead="Discordの運営ロールでログインしてください。"
        >
          <template #actions
            ><a
              class="button-primary"
              href="/api/v1/admin/auth/discord?next=%2Fadmin%2F"
              >Discordでログイン</a
            ></template
          >
        </AdminPage>
      </main>
      <template v-else-if="viewer"
        ><div class="admin-shell">
          <AdminNav :current-path="route.path" />
          <slot /></div></template
    ></RequestState>
  </div>
</template>
