// No network or saved state. The page itself contains the entire citation.
for (const details of document.querySelectorAll('details.citation')) {
  const button = details.querySelector('button');
  const citation = details.querySelector('p');
  const status = details.querySelector('[role="status"]');
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(citation.innerText);
      status.textContent = button.dataset.copied;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(citation);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = button.dataset.select;
    }
  });
}
