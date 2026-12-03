<script setup lang="ts">
const route = useRoute()

await navigateTo(
  {
    path: '/verify-email',
    query: route.query,
  },
  { replace: true },
)
</script>

<template>
  <div />
</template>
