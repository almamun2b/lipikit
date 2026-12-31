<script setup>
import { definePlugin, defineTool, insertMedia } from '@lipikit/element';
import { ref } from 'vue';

const body = ref('<p>Hello</p>');

const library = ref(null);
let editorOfLibrary = null;
const PICTURES = [
  { src: './pictures/sun.svg', name: 'Sun' },
  { src: './pictures/moon.svg', name: 'Moon' },
];

const mine = definePlugin({
  name: 'mine',
  tools: [
    defineTool({
      id: 'signature',
      label: 'Signature',
      icon: 'signature',
      run: ({ editor }) =>
        editor.chain().focus().insertContent({ type: 'text', text: '— The team' }).run(),
    }),
  ],
});

// Made once, outside the template: a new object would set the editor up again.
const options = {
  plugins: [mine],
  toolbar: 'bold italic | image signature',
  icons: { signature: '✍️' },
  toolOptions: {
    image: [
      {
        id: 'library',
        label: 'From our pictures',
        run: ({ editor }) => {
          editorOfLibrary = editor;
          library.value.showModal();
        },
      },
    ],
  },
};

const choose = ({ src }) => {
  library.value.close();
  insertMedia(editorOfLibrary, 'image', { src });
};
</script>

<template>
  <h1>Lipikit with Vue</h1>
  <lipikit-editor
    label="Body"
    :options.prop="options"
    :value.prop="body"
    @input="body = $event.target.value"
  ></lipikit-editor>
  <pre data-testid="body">{{ body }}</pre>

  <dialog ref="library" aria-label="Our pictures">
    <button v-for="picture in PICTURES" :key="picture.src" type="button" @click="choose(picture)">
      <img :src="picture.src" alt="" width="96" height="96" />
      {{ picture.name }}
    </button>
    <form method="dialog"><button>Close</button></form>
  </dialog>
</template>
