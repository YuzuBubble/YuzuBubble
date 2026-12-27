/* Run from the repository root with Node.js 22 or newer. No packages or login needed. */
import { readFile, writeFile } from 'node:fs/promises';

async function calendar() {
  const response = await fetch('https://github.com/users/YuzuBubble/contributions', {
    headers: { 'User-Agent': 'YuzuBubble-profile-calendar', 'Accept-Language': 'en' },
    signal: AbortSignal.timeout(25000)
  });
  if (!response.ok) throw Error(`Contribution calendar returned HTTP ${response.status}`);
  const days = [];
  for (const [tag] of (await response.text()).matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = tag.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const level = tag.match(/\bdata-level="([0-4])"/)?.[1];
    if (!date || !level) throw Error('Unexpected day markup');
    days.push({ date, level: Number(level) });
  }
  days.sort((a,b) => a.date.localeCompare(b.date));
  const contiguous = days.every(({date},i) => Date.parse(date) - Date.parse(days[0].date) === i * 86400000);
  if (!contiguous || days.length < 350 || days.length > 375) {
    throw Error('Incomplete contribution calendar. Keeping the previous version.');
  }
  return days;
}

async function drawing(name) {
  const svg = await readFile(`scripts/${name}.svg`, 'utf8');
  return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')).trim().replace(/\r\n/g, '\n');
}

function render(days, heading, kitten, dark, mobile) {
  const colors = dark ? ['#183732','#275e4b','#32ac79','#5dde93','#90f5b8']
                      : ['#dbf4e9','#9de6b3','#51ce87','#1aa369','#08774d'];
  const first = new Date(days[0].date).getUTCDay();
  const cols = Math.ceil((first+days.length)/7);
  const [width, height] = mobile ? [480, 424] : [900, 252];
  const across = mobile ? Math.ceil(cols/2) : cols;
  const left = (width - across*16)/2;
  const x = col => left + 16*col + 6.5;
  const y = (row, line) => 108 + 16*row + 172*line;
  const levels = colors.map(() => []);
  const labels = [];
  const stops = new Map();
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  days.forEach(({date,level},i) => {
    const week = Math.floor((first+i)/7), row = (first+i)%7;
    const col = week % across, line = Math.floor(week/across);
    levels[level].push(`<rect x="${x(col)-6.5}" y="${y(row,line)}" width="13" height="13" rx="3.7"/>`);
    if (date.endsWith('-01') && week < cols-1) {
      labels.push(`<text x="${x(col)}" y="${242+172*line}">${months[Number(date.slice(5,7))-1]}</text>`);
    }
    if (level && (!stops.has(week) || level > stops.get(week).level)) stops.set(week,{ row, level });
  });

  // The paws land on the most active square of each week. In quiet stretches the cat bounds up and down.
  const route = [];
  const low = 2, high = across-3;
  for (let line=0; line<(mobile ? 2 : 1); line++) {
    for(let i=low; i<=high; i++){
      const col = line ? high + low - i : i;
      const week = col + line * across;
      const row = stops.get(week)?.row ?? 2.6 + Math.sin(week*.37)*1.8;
      route.push({ x:x(col), y:y(row,line) });
    }
  }
  const frames=[];
  for (let i=0; i<route.length; i++){
    const here = route[i], next = route[i+1], t = i/(route.length-1);
    const step = (at,px,py) => `${(100*at).toFixed(3)}%{transform:translate(${px}px,${Math.round(py)}px)}`;
    frames.push(step(t,here.x,here.y));
    if (next) {
      const arc = Math.min(17, 5 + Math.abs(next.y-here.y)/5);
      frames.push(step(t+.5/(route.length-1), (here.x+next.x)/2, (here.y+next.y)/2-arc));
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="柚子猫巡逻中 · YuzuBubble 的 GitHub 贡献日历">
<title>柚子猫巡逻中</title>
<desc>每个格子代表一天，绿色越深或越亮代表当天的贡献越多。头顶柚子的小白猫在格子上来回跑动。</desc>
<defs>
  <path id="spark" d="M0-11Q1.4-1.4 10 0Q1.4 1.4 0 11Q-1.4 1.4-10 0Q-1.4-1.4 0-11Z"/>
  <g id="paw">
    <ellipse cx="-12" cy="-3" rx="3.5" ry="5" transform="rotate(-18 -12 -3)"/>
    <ellipse cx="-5" cy="-10" rx="3.8" ry="5"/><ellipse cx="5" cy="-10" rx="3.8" ry="5"/>
    <ellipse cx="12" cy="-3" rx="3.5" ry="5" transform="rotate(18 12 -3)"/>
    <path d="M-8 4Q0-7 8 4C18 16 7 15 3 13Q0 12-3 13C-7 15-18 16-8 4Z"/>
  </g>
</defs>
<style>
.citrus {fill:${dark?'#ffc15c':'#e98715'};stroke:${dark?'#ffc15c':'#e98715'};stroke-width:15}
.mint {fill:${dark?'#6ee5c7':'#129d86'};stroke:${dark?'#6ee5c7':'#129d86'};stroke-width:15}
.trail {stroke:${dark?'#37554f':'#a4e1d1'}}
.pad {fill:${dark?'#ff9da5':'#ff96a0'}}
text {font:600 ${mobile?16:14}px "Segoe UI",Helvetica,sans-serif;fill:${dark?'#9cbcb4':'#547a70'}}
.walk {transform:translate(${width/2}px,159px)}
.head {transform-origin:11px -32px}
.far,.near {transform-origin:0px -11px}
.blink {transform-origin:16px -33px}
.tail {transform-origin:-23px -18px}
@keyframes walk {
${frames.join('\n')}
}
@keyframes turn {0%,100%{transform:scaleX(1)}50%{transform:scaleX(${mobile?1:-1})}${mobile?'25%,75%{transform:scaleX(-1)}':''}}
@keyframes feet {from{transform:skewX(-33deg)}to{transform:skewX(33deg)}}
@keyframes wag {from{transform:rotate(-17deg)}to{transform:rotate(21deg)}}
@keyframes bob {to{transform:translateY(-2px) rotate(4deg)}}
@keyframes blink {0%,45%,51%,100%{transform:scaleY(1)}48%{transform:scaleY(.08)}}
@keyframes shine {0%,100%{opacity:.34;transform:scale(.66)}50%{opacity:1;transform:scale(1.16)}}
@keyframes dust {0%{opacity:0;transform:translate(0,0)}25%{opacity:1}100%{opacity:0;transform:translate(-37px,-20px) scale(.4)}}
@media (prefers-reduced-motion:no-preference) {
  .walk {animation:walk 12s linear infinite alternate}
  .turn {animation:turn 24s steps(1,end) infinite}
  .near {animation:feet .16s ease-in-out alternate infinite}
  .far {animation:feet .16s ease-in-out alternate-reverse infinite}
  .tail {animation:wag .36s ease-in-out alternate infinite}
  .head {animation:bob .25s ease-in-out alternate infinite}
  .blink {animation:blink 3.9s linear infinite}
  .twinkle {animation:shine 2.3s ease-in-out infinite}
  .dust {animation:dust 1.1s linear infinite}
  .later {animation-delay:-.56s}
}
</style>
<g transform="${mobile?'translate(-129 1) scale(.82)':'translate(0)'}">${heading}</g>
${levels.map((rects,i)=>`<g fill="${colors[i]}">${rects.join('')}</g>`).join('\n')}
${labels.join('\n')}
<g class="walk">
  <ellipse cy="2" rx="24" ry="4" fill="#268658" opacity=".21"/>
  <g class="turn">
    <g transform="translate(-33 -11) scale(.64)" fill="#ffb423"><use href="#spark" class="dust"/></g>
    <g transform="translate(-24 -30) scale(.5)" fill="#ff987d"><use href="#spark" class="dust later"/></g>
    <g transform="scale(.91)">
${kitten}
    </g>
  </g>
</g>
</svg>\n`;
}
async function main(){
  const [days,heading,kitten] = await Promise.all([calendar(), drawing('heading'), drawing('kitten')]);
  for (const mobile of [false,true]) {
    for (const dark of [false,true]) {
      const file = `assets/patrol${mobile?'-mobile':''}${dark?'-night':''}.svg`;
      await writeFile(file,render(days,heading,kitten,dark,mobile));
    }
  }
  console.log(`Updated ${days.length} days through ${days.at(-1).date}`);
}
main().catch(error => {console.error(error);process.exitCode=1});
