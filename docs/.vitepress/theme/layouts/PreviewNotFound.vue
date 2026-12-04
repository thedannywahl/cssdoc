<script setup lang="ts">
import { withBase } from "vitepress";
</script>

<template>
  <main class="NotFound">
    <p class="code">404</p>
    <h1 class="title"><bdi>Preview no longer available</bdi></h1>
    <div class="divider" aria-hidden="true" />
    <p class="message">
      <bdi>This preview has been released. Visit the current documentation.</bdi>
    </p>
    <div class="action">
      <a class="link" :href="withBase('/')"><bdi>Take me home</bdi></a>
    </div>
  </main>
</template>

<style scoped>
.NotFound {
  padding: 4rem 1.5rem 6rem;
  text-align: center;
}

.code {
  font-size: 4rem;
  font-weight: 600;
  line-height: 1;
}

.title {
  padding-top: 0.75rem;
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1;
}

.divider {
  width: 4rem;
  height: 1px;
  margin: 1.5rem auto 1.125rem;
  background: var(--vp-c-divider);
}

.message {
  max-width: 16rem;
  margin: 0 auto;
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  font-weight: 500;
}

.action {
  padding-top: 1.25rem;
}

.link {
  display: inline-block;
  padding: 0.1875rem 1rem;
  border: 1px solid var(--vp-c-brand-1);
  border-radius: 1rem;
  color: var(--vp-c-brand-1);
  font-size: 0.875rem;
  font-weight: 500;
  transition:
    border-color 0.25s,
    color 0.25s;
}

.link:hover {
  border-color: var(--vp-c-brand-2);
  color: var(--vp-c-brand-2);
}

@media (min-width: 48rem) {
  .NotFound {
    padding: 6rem 2rem 10.5rem;
  }
}
</style>
