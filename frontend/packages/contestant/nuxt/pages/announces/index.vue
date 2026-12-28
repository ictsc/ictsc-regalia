<script setup lang="ts">
import NoticeListView from "~/components/announce/NoticeListView.vue";
import WebPushSettings from "~/components/announce/WebPushSettings.vue";
import { api } from "@ictsc/api";
import { fetchNotices } from "~/features/announce";
import { useReadAnnouncements } from "~/features/announce-read-status";
const { isRead, markAsRead, markAsUnread, markAllAsRead } =
  useReadAnnouncements();
const readSlugs = computed(() =>
  (data.value ?? []).filter((n) => isRead(n.slug)).map((n) => n.slug),
);
function toggleRead(slug: string) {
  if (isRead(slug)) markAsUnread(slug);
  else markAsRead(slug);
}
useHead({ title: "お知らせ" });
const { data, error, pending, refresh } = await useAsyncData("notices", () =>
  fetchNotices(api),
);
const { state: push, enable: enablePush, disable: disablePush } = useWebPush();
</script>
<template>
  <main>
    <NoticeListView
      :notices="data ?? undefined"
      :read-slugs="readSlugs"
      :pending="pending"
      :error="error"
      @toggle-read="toggleRead"
      @mark-all-read="markAllAsRead(data ?? [])"
      @retry="refresh"
    >
      <template #settings>
        <WebPushSettings
          :subscribed="push.status === 'subscribed'"
          :unconfirmed="push.status === 'unconfirmed'"
          :supported="push.supported"
          :server-enabled="push.serverEnabled"
          :busy="push.busy"
          :error="push.error"
          @enable="enablePush"
          @disable="disablePush"
        />
      </template>
    </NoticeListView>
  </main>
</template>
