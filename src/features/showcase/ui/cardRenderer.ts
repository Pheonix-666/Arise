import { CardData } from '../domain/types';

function drawHexagon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number
) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const px = x + radius * Math.cos(angle);
    const py = y + radius * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export async function renderCardToCanvas(
  cardData: CardData,
  scale: number = 1.0
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback to system fonts
    }
  }

  const { width: origWidth, height: origHeight } = cardData.dimensions;
  const width = Math.round(origWidth * scale);
  const height = Math.round(origHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context');

  ctx.scale(scale, scale);

  // 1. Dark Void Background (#030508)
  ctx.fillStyle = '#030508';
  ctx.fillRect(0, 0, origWidth, origHeight);

  // Radial Energy Core
  const coreGrad = ctx.createRadialGradient(
    origWidth / 2,
    origHeight * 0.42,
    50,
    origWidth / 2,
    origHeight * 0.42,
    origWidth * 0.75
  );
  coreGrad.addColorStop(0, cardData.themeTokens.glow);
  coreGrad.addColorStop(1, 'rgba(3, 5, 8, 0)');
  ctx.fillStyle = coreGrad;
  ctx.fillRect(0, 0, origWidth, origHeight);

  // Cyber Grid Lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  const gridSize = 60;
  for (let x = 0; x < origWidth; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, origHeight);
    ctx.stroke();
  }
  for (let y = 0; y < origHeight; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(origWidth, y);
    ctx.stroke();
  }

  // 2. Corner Bracket Accents
  ctx.strokeStyle = cardData.themeTokens.primary;
  ctx.lineWidth = 4;
  const margin = 48;
  const arm = 36;
  // Top-Left
  ctx.beginPath();
  ctx.moveTo(margin, margin + arm);
  ctx.lineTo(margin, margin);
  ctx.lineTo(margin + arm, margin);
  ctx.stroke();
  // Top-Right
  ctx.beginPath();
  ctx.moveTo(origWidth - margin - arm, margin);
  ctx.lineTo(origWidth - margin, margin);
  ctx.lineTo(origWidth - margin, margin + arm);
  ctx.stroke();
  // Bottom-Left
  ctx.beginPath();
  ctx.moveTo(margin, origHeight - margin - arm);
  ctx.lineTo(margin, origHeight - margin);
  ctx.lineTo(margin + arm, origHeight - margin);
  ctx.stroke();
  // Bottom-Right
  ctx.beginPath();
  ctx.moveTo(origWidth - margin - arm, origHeight - margin);
  ctx.lineTo(origWidth - margin, origHeight - margin);
  ctx.lineTo(origWidth - margin, origHeight - margin - arm);
  ctx.stroke();

  // 3. Header Wordmark: [ SYSTEM // HUNTER ACHIEVEMENT ]
  ctx.textAlign = 'center';
  ctx.font = '700 24px "SF Mono", "Fira Code", monospace, sans-serif';
  ctx.fillStyle = cardData.themeTokens.primary;
  ctx.fillText('[ SYSTEM // HUNTER RECORD ARCHIVE ]', origWidth / 2, margin + 50);

  // 4. Glowing Rank Crest (if rank is present)
  const crestY = origHeight * 0.32;
  if (cardData.rank) {
    ctx.save();
    ctx.shadowColor = cardData.themeTokens.primary;
    ctx.shadowBlur = 35;
    ctx.strokeStyle = cardData.themeTokens.primary;
    ctx.lineWidth = 6;
    drawHexagon(ctx, origWidth / 2, crestY, 95);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    drawHexagon(ctx, origWidth / 2, crestY, 90);
    ctx.fill();
    ctx.restore();

    ctx.font = '900 76px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(cardData.rank, origWidth / 2, crestY);
    ctx.textBaseline = 'alphabetic';

    ctx.font = '700 20px "SF Mono", monospace, sans-serif';
    ctx.fillStyle = cardData.themeTokens.primary;
    ctx.fillText(`${cardData.rank}-RANK`, origWidth / 2, crestY + 130);
  }

  // 5. Hunter Name (if opted-in via privacy)
  if (cardData.hunterName) {
    ctx.font = '700 32px "SF Mono", monospace, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(cardData.hunterName.toUpperCase(), origWidth / 2, origHeight * 0.52);
  }

  // 6. Big Headline Stat
  ctx.save();
  ctx.shadowColor = cardData.themeTokens.primary;
  ctx.shadowBlur = 24;
  ctx.font = '900 64px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(cardData.headline, origWidth / 2, origHeight * 0.62);
  ctx.restore();

  // 7. Subline Stat (if opted-in via privacy)
  if (cardData.subline) {
    ctx.font = '600 28px "SF Mono", monospace, sans-serif';
    ctx.fillStyle = cardData.themeTokens.primary;
    ctx.fillText(cardData.subline, origWidth / 2, origHeight * 0.69);
  }

  // 8. Proof of Progress & Streak Pill (athletic trust signal)
  if (cardData.verification || cardData.streakDays) {
    const badges: string[] = [];
    if (cardData.verification === 'camera') {
      badges.push('OPTICAL VERIFIED · 1.0x XP');
    } else if (cardData.verification === 'manual') {
      badges.push('SELF-LOGGED · 0.6x XP');
    }
    if (cardData.streakDays && cardData.streakDays > 0) {
      badges.push(`${cardData.streakDays}D STREAK`);
    }
    ctx.font = '700 20px "SF Mono", monospace, sans-serif';
    ctx.fillStyle = cardData.verification === 'camera' ? '#34d399' : '#94a3b8';
    ctx.fillText(badges.join('   •   '), origWidth / 2, origHeight * 0.74);
  }

  // 9. Level Badge (if opted-in via privacy)
  if (cardData.level !== undefined) {
    ctx.font = '700 24px "SF Mono", monospace, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillText(`LEVEL ${cardData.level}`, origWidth / 2, origHeight * 0.79);
  }

  // 10. Date (if opted-in via privacy)
  if (cardData.date) {
    ctx.font = '500 20px "SF Mono", monospace, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillText(`LOGGED: ${cardData.date}`, origWidth / 2, origHeight * 0.84);
  }

  // 11. Footer "ARISE" Wordmark
  ctx.font = '900 38px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A R I S E', origWidth / 2, origHeight - margin - 30);

  ctx.font = '700 16px "SF Mono", monospace, sans-serif';
  ctx.fillStyle = cardData.themeTokens.primary;
  ctx.fillText('TRAIN · PROGRESS · EARN · SHOWCASE', origWidth / 2, origHeight - margin);

  return canvas;
}

export async function renderCardToBlob(
  cardData: CardData,
  scale: number = 1.0
): Promise<Blob> {
  const canvas = await renderCardToCanvas(cardData, scale);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      // Free canvas backing store
      canvas.width = 0;
      canvas.height = 0;
      if (blob) resolve(blob);
      else reject(new Error('Canvas toBlob conversion failed'));
    }, 'image/png');
  });
}

export async function createCardObjectUrl(
  cardData: CardData,
  scale: number = 0.5
): Promise<{ url: string; revoke: () => void }> {
  const blob = await renderCardToBlob(cardData, scale);
  const url = URL.createObjectURL(blob);
  return {
    url,
    revoke: () => {
      URL.revokeObjectURL(url);
    },
  };
}
