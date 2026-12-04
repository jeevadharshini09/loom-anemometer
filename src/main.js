const canvas = document.getElementById('game-canvas');

if (canvas) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b1410';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#e0a94d';
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('G0850: Loom Anemometer', canvas.width / 2, canvas.height / 2 - 12);
  ctx.fillStyle = '#b8a993';
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText('Initializing tapestry weaving loft...', canvas.width / 2, canvas.height / 2 + 20);
}
