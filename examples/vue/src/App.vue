<script setup>
import { ref } from 'vue';

const body = ref('<p>Hello</p>');
</script>

<template>
  <h1>Lipikit with Vue</h1>
  <lipikit-editor
    label="Body"
    preset="blog"
    :value.prop="body"
    @input="body = $event.target.value"
  ></lipikit-editor>
  <pre data-testid="body">{{ body }}</pre>
</template>
