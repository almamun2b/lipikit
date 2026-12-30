/** The pieces of a streamed answer: `return textStream(await fetch('/api/write', …))`. */
export async function* textStream(response: Response): AsyncGenerator<string> {
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  if (!response.body) return;
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    void reader.cancel();
  }
}
