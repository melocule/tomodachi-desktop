// Words you type for what it likes go on a list (docs/words.sql), without who typed them, so that popular ones can get a drawn icon.
features.add('words', {
  note(word) {
    if (features.world.kept) window.tomodachi?.noteWord?.(word);
  },
});
// What happens with a word you type, said once.
function wordNotice() {
  const [look, note] = [features.get('stickers')?.usable(), Boolean(features.get('words') && features.world.kept && window.tomodachi?.noteWord)];
  if ((!look && !note) || features.load('words')?.told) return '';
  features.save('words', { told: true });
  const what = [look && 'looked up on KLIPY', note && 'saved without your name, so it can get an icon'].filter(Boolean).join(' and ');
  const p = document.createElement('p');
  p.className = 'word-notice';
  p.textContent = `what you type is ${what}`;
  return p;
}
