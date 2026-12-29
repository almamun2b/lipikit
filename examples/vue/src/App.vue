<script setup>
import { ref } from 'vue';

const body = ref('<p>Hello</p>');
</script>

<template>
  <h1>Kolom with Vue</h1>
  <kolom-editor
    label="Body"
    preset="blog"
    :value.prop="body"
    @input="body = $event.target.value"
  ></kolom-editor>
  <pre data-testid="body">{{ body }}</pre>
</template>
