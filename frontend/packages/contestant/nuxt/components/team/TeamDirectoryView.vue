<script setup lang="ts">
import MarkdownContent from "@ictsc/ui/components/MarkdownContent.vue";
import RequestState from "@ictsc/ui/components/RequestState.vue";
import type { TeamProfile } from "~/features/models";

defineProps<{
  teams?: TeamProfile[];
  pending?: boolean;
  error?: unknown;
}>();
defineEmits<{ retry: [] }>();
</script>
<template>
  <h1 class="page-title">チーム</h1>
  <RequestState :error="error" :pending="pending" @retry="$emit('retry')"
    ><section v-for="team in teams" :key="team.code" class="content-section">
      <header class="team-heading">
        <h2>{{ team.name }}</h2>
        <p>{{ team.organization }}</p>
      </header>
      <div class="team-members">
        <article
          v-for="member in team.members"
          :key="member.name"
          class="team-member"
        >
          <h3>
            {{ member.displayName }} <small>@{{ member.name }}</small>
          </h3>
          <MarkdownContent
            v-if="member.selfIntroduction"
            :source="member.selfIntroduction"
            block-external-images
          />
        </article>
      </div></section
  ></RequestState>
</template>
<style scoped>
.team-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 16px;
  margin-bottom: 16px;
}
.team-heading h2,
.team-heading p {
  margin: 0;
}
.team-heading p {
  color: var(--muted);
  font-size: var(--type-caption);
}
/* Each member is one block of two columns: name, handle, then their
   introduction. A team of five fills ten of the twelve columns in one row;
   on eight columns four fit, and a phone shows one per line. */
.team-members {
  display: grid;
  grid-template-columns: repeat(auto-fill, var(--span-2));
  gap: 24px var(--grid-gutter);
}
@media (max-width: 760px) {
  .team-members {
    grid-template-columns: minmax(0, 1fr);
  }
}
.team-member h3 {
  margin: 0;
  font-size: var(--type-body);
}
.team-member small {
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--type-caption);
  font-weight: 400;
  /* Another typeface must not make the name's line taller. */
  line-height: 0;
}
.team-member :deep(.markdown) {
  --md-line: var(--leading-body);
  margin-top: 8px;
  font-size: var(--type-caption);
}
.team-member :deep(.markdown > :first-child) {
  margin-top: 0;
}
.team-member :deep(.markdown > :last-child) {
  margin-bottom: 0;
}
</style>
