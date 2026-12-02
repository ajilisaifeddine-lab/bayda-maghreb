<script lang="ts">
  import Play from '@lucide/svelte/icons/play';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
  import AlertCircle from '@lucide/svelte/icons/alert-circle';
  import Code2 from '@lucide/svelte/icons/code-2';
  import Volume2 from '@lucide/svelte/icons/volume-2';
  import Star from '@lucide/svelte/icons/star';
  import { buildKidStarterBlocks, buildCodeFromKidBlocks, buildKidVisualTrace, getRobotMissionsForBand, simulateRobotRun, getStoryMissionsForBand, evaluateStoryMission, resolveKidTier, KID_LESSONS, localizeKidLesson, verifyKidLesson, type KidBand, type KidBlockStep, type RobotCommand } from '../../../web-lab/kid-engine.js';
  import { getDialectKidLexicon, getDialectAdaptedMiniGames } from '../lib/dialectScaffolding';
  import { t, getLangMeta, type UiLocale } from '../lib/i18n';
  import { playFeedbackTone, speakText } from '../lib/preferences.svelte';
  import type { DialectState } from '../../../web-lab/engine.js';
  interface Props { dialectId: string; dialectName: string; dialectSource: 'downloaded' | 'example' | 'none'; keywords: Record<string, string>; vocabulary: Record<string, string>; locale: UiLocale; onRunGeneratedCode: (generatedCode: string) => void; }
  let { dialectId, dialectName, dialectSource, keywords, vocabulary, locale, onRunGeneratedCode }: Props = $props();
  let kidTab = $state<'robot' | 'blocks' | 'stories' | 'games' | 'lessons'>('robot');
  let band = $state<KidBand>('6-7');
  let stars = $state(0);
  let missionIdx = $state(0);
  let robotQueue = $state<RobotCommand[]>([]);
  let blocks = $state<KidBlockStep[]>([]);
  let gameMsg = $state('');
  let gameOk = $state<boolean | null>(null);
  let plankChosen = $state<string[]>([]);
  let vaultGuess = $state('');
  let lessonIdx = $state(0);
  let chosenTiles = $state<Array<{ id: string; label: string; code: string }>>([]);
  let lessonStatus = $state<{ ok: boolean; msg: string } | null>(null);
  let dialectState = $derived<DialectState>({ id: dialectId, source: dialectSource, keywords, vocabulary });
  let lex = $derived(getDialectKidLexicon(dialectId, dialectState));
  let tier = $derived(resolveKidTier(stars, band));
  let missions = $derived(getRobotMissionsForBand(band));
  let activeMission = $derived(missions[missionIdx] ?? missions[0]);
  let simResult = $derived(simulateRobotRun(robotQueue, activeMission));
  let generatedCode = $derived(buildCodeFromKidBlocks(blocks, keywords));
  let visualTrace = $derived(buildKidVisualTrace(blocks));
  let storyMissions = $derived(getStoryMissionsForBand(band));
  let adapted = $derived(getDialectAdaptedMiniGames(band, dialectState));
  let bandLessons = $derived(KID_LESSONS.filter((l) => l.band === band).map((l) => localizeKidLesson(l, dialectId)));
  let curLesson = $derived(bandLessons[lessonIdx] ?? bandLessons[0]);
  $effect(() => { blocks = buildKidStarterBlocks(band, dialectState, locale); plankChosen = []; chosenTiles = []; lessonStatus = null; gameMsg = ''; gameOk = null; });
  $effect(() => { if (missionIdx >= missions.length) missionIdx = 0; if (lessonIdx >= bandLessons.length) lessonIdx = 0; });
  $effect(() => { if (simResult.solved) playFeedbackTone('ok'); else if (simResult.hitRock || simResult.outOfBounds) playFeedbackTone('err'); });
  function addRobotCmd(cmd: RobotCommand) { if (robotQueue.length < 16) { robotQueue = [...robotQueue, cmd]; playFeedbackTone('tap'); } }
  function addSimpleBlock(kind: 'say' | 'move' | 'jump', custom?: string) {
    const payload = custom || (kind === 'say' ? lex.greeting : kind === 'move' ? lex.moveWord : lex.jumpWord);
    blocks = [...blocks, { id: 'kb-' + Date.now() + '-' + blocks.length, kind, payload, steps: 1 }];
  }
  function earnStar() { stars += 1; playFeedbackTone('ok'); speakText(lex.winWord, getLangMeta(locale).speechLang); }
  function cellType(cx: number, cy: number): 'bot' | 'rock' | 'star' | 'collected' | 'empty' {
    if (simResult.finalX === cx && simResult.finalY === cy) return 'bot';
    if (activeMission.rocks.some((r) => r.x === cx && r.y === cy)) return 'rock';
    if (activeMission.stars.some((s) => s.x === cx && s.y === cy)) return simResult.collectedKeys.includes(cx + ',' + cy) ? 'collected' : 'star';
    return 'empty';
  }
  const cmdBtns: Array<{ cmd: RobotCommand; label: string }> = [
    { cmd: 'forward', label: 'Forward' }, { cmd: 'left', label: 'Left' }, { cmd: 'right', label: 'Right' }, { cmd: 'collect', label: 'Collect' },
    { cmd: 'up', label: 'Up' }, { cmd: 'down', label: 'Down' }, { cmd: 'dir_left', label: 'L-Step' }, { cmd: 'dir_right', label: 'R-Step' }
  ];
</script>
<section class="kid-panel" aria-label={t(locale, 'modeKid')}>
  <div class="kid-head">
    <div class="kid-tabs" role="tablist">
      <button type="button" role="tab" class:active={kidTab === 'robot'} onclick={() => (kidTab = 'robot')}>{t(locale, 'kidRobot')}</button>
      <button type="button" role="tab" class:active={kidTab === 'blocks'} onclick={() => (kidTab = 'blocks')}>{t(locale, 'kidBlocks')}</button>
      <button type="button" role="tab" class:active={kidTab === 'stories'} onclick={() => (kidTab = 'stories')}>{t(locale, 'kidStories')}</button>
      <button type="button" role="tab" class:active={kidTab === 'games'} onclick={() => (kidTab = 'games')}>{t(locale, 'kidGames')}</button>
      <button type="button" role="tab" class:active={kidTab === 'lessons'} onclick={() => (kidTab = 'lessons')}>{t(locale, 'kidLessons')}</button>
    </div>
    <div class="kid-meta">
      <span class="star-pill"><Star size={14} /> {stars} ({tier.band})</span>
      <div class="band-group" role="group">
        <button type="button" class:active={band === '4-5'} onclick={() => (band = '4-5')}>4-5</button>
        <button type="button" class:active={band === '6-7'} onclick={() => (band = '6-7')}>6-7</button>
        <button type="button" class:active={band === '8-9'} onclick={() => (band = '8-9')}>8-9</button>
      </div>
    </div>
  </div>
  {#if kidTab === 'robot'}
    <div class="robot-layout">
      <div class="grid-box">
        <div class="mission-select">{#each missions as m, i (m.id)}<button type="button" class:active={missionIdx === i} onclick={() => { missionIdx = i; robotQueue = []; }}>#{i + 1}</button>{/each}</div>
        <div class="board" style={'grid-template-columns: repeat(' + activeMission.size + ', 1fr);'}>
          {#each Array.from({ length: activeMission.size * activeMission.size }, (_, idx) => idx) as idx (idx)}
            {@const cx = idx % activeMission.size}{@const cy = Math.floor(idx / activeMission.size)}{@const kind = cellType(cx, cy)}
            <div class={'cell cell-' + kind}>{#if kind === 'bot'}<span>🤖</span>{:else if kind === 'star'}<span>⭐</span>{:else if kind === 'collected'}<span>✅</span>{:else if kind === 'rock'}<span>🪨</span>{/if}</div>
          {/each}
        </div>
      </div>
      <div class="robot-controls">
        <p class="hint-line" dir="ltr">{activeMission.titleHint}</p>
        <div class="cmd-buttons">
          {#each (band === '4-5' ? cmdBtns.slice(4) : cmdBtns.slice(0, 4)) as btn (btn.cmd)}<button type="button" onclick={() => { addRobotCmd(btn.cmd); }}>{btn.label}</button>{/each}
          <button type="button" onclick={() => (robotQueue = [])}><RotateCcw size={14} /></button>
        </div>
        <div class="queue-box">{#each robotQueue as c, i (i)}<span class="q-chip">{i + 1}. {c}</span>{/each}</div>
        {#if simResult.solved}<div class="status-msg ok"><CheckCircle2 size={16} /><span>{lex.winWord}</span><button type="button" class="add-btn" onclick={earnStar}>+1 ⭐</button></div>{:else if simResult.hitRock || simResult.outOfBounds}<div class="status-msg fail"><AlertCircle size={16} /><span>Retry</span></div>{/if}
      </div>
    </div>
  {:else if kidTab === 'blocks'}
    <div class="blocks-layout">
      <div class="blocks-toolbar">
        <button type="button" class="add-btn" onclick={() => { addSimpleBlock('say', lex.greeting); }}>+ {lex.greeting}</button>
        <button type="button" class="add-btn" onclick={() => { addSimpleBlock('say', lex.welcome); }}>+ {lex.welcome}</button>
        <button type="button" class="add-btn" onclick={() => { addSimpleBlock('move', lex.moveWord); }}>+ {lex.moveWord}</button>
        <button type="button" class="add-btn" onclick={() => { addSimpleBlock('jump', lex.jumpWord); }}>+ {lex.jumpWord}</button>
        <button type="button" class="add-btn" onclick={() => speakText(lex.greeting + ' ' + lex.welcome, getLangMeta(locale).speechLang)}><Volume2 size={14} /></button>
        <button type="button" class="run-btn" onclick={() => { onRunGeneratedCode(generatedCode); }}><Play size={15} /><span>{t(locale, 'run')}</span></button>
      </div>
      <div class="blocks-split">
        <div class="block-list">
          {#each blocks as b (b.id)}<div class="block-card"><div><strong>{b.kind.toUpperCase()}</strong><span>{b.payload}</span></div><button type="button" class="del-btn" aria-label="Delete" onclick={() => (blocks = blocks.filter((x) => (x.id === b.id) === false))}><Trash2 size={14} /></button></div>{/each}
          <div class="trace-strip">{#each visualTrace as tr (tr.id)}<span class="q-chip">{tr.stepNumber}. {tr.output}</span>{/each}</div>
        </div>
        <div class="generated-box"><div class="gen-head"><Code2 size={15} /><span>{dialectName}</span></div><pre class="code-font" dir={dialectId.endsWith('-arab') ? 'rtl' : 'ltr'}>{generatedCode}</pre></div>
      </div>
    </div>
  {:else if kidTab === 'stories'}
    <div class="cards-grid">
      {#each storyMissions as m (m.id)}
        {@const ok = evaluateStoryMission(m, generatedCode, keywords, visualTrace.map((s) => s.output), true)}
        <div class="game-card"><strong>{m.emoji} {m.id}</strong><span class="muted">{lex.sayKw} / {lex.greeting}</span><button type="button" class="run-btn" onclick={() => { onRunGeneratedCode(generatedCode); if (ok) earnStar(); }}>{ok ? 'OK +⭐' : t(locale, 'run')}</button></div>
      {/each}
    </div>
  {:else if kidTab === 'games'}
    <div class="game-box">
      {#if band === '4-5' && adapted.games.soundMatch?.[0]}
        {@const sm = adapted.games.soundMatch[0]}
        <p class="hint-line"><strong>{sm.word}</strong></p>
        <div class="cmd-buttons">{#each sm.options as opt (opt.conceptKey)}<button type="button" onclick={() => { const good = opt.emoji === sm.emoji; gameOk = good; gameMsg = good ? lex.winWord : lex.rain; if (good) earnStar(); else playFeedbackTone('err'); }}>{opt.emoji} {opt.conceptKey}</button>{/each}</div>
      {:else if band === '6-7' && adapted.games.bridgeBuilder?.[0]}
        {@const br = adapted.games.bridgeBuilder[0]}
        <p class="hint-line">{br.goal}</p>
        <div class="cmd-buttons">{#each br.planks as pl (pl.id)}<button type="button" onclick={() => { plankChosen = [...plankChosen, pl.id]; if (plankChosen.length === br.order.length) { const good = br.order.every((id: string, i: number) => plankChosen[i] === id); gameOk = good; gameMsg = good ? lex.winWord : 'Retry'; if (good) earnStar(); else { playFeedbackTone('err'); plankChosen = []; } } }}>{pl.label}</button>{/each}</div>
      {:else if adapted.games.conditionLab?.[0]}
        {@const cl = adapted.games.conditionLab[0]}
        <p class="hint-line">{cl.goal}</p>
        <div class="cmd-buttons">{#each cl.options as opt (opt.expr)}<button type="button" onclick={() => { gameOk = opt.ok; gameMsg = opt.ok ? lex.winWord : lex.rain; if (opt.ok) earnStar(); else playFeedbackTone('err'); }}>{opt.expr}</button>{/each}</div>
      {/if}
      {#if adapted.games.vaultCracker?.[0]}
        {@const vc = adapted.games.vaultCracker[0]}
        <div class="vault-row"><code>{vc.steps.join(' -> ')}</code><input type="text" bind:value={vaultGuess} placeholder="PIN" /><button type="button" class="add-btn" onclick={() => { const good = Number(vaultGuess) === vc.answer; gameOk = good; gameMsg = good ? lex.winWord : 'Retry'; if (good) earnStar(); else playFeedbackTone('err'); }}>OK</button></div>
      {/if}
      {#if gameMsg}<div class={'status-msg ' + (gameOk ? 'ok' : 'fail')}>{gameMsg}</div>{/if}
    </div>
  {:else if curLesson}
    {@const tiles = curLesson.buildTiles(keywords)}
    <div class="game-box">
      <div class="mission-select">{#each bandLessons as ls, i (ls.id)}<button type="button" class:active={lessonIdx === i} onclick={() => { lessonIdx = i; chosenTiles = []; lessonStatus = null; }}>{ls.emoji} #{i + 1}</button>{/each}</div>
      <p class="hint-line">{curLesson.emoji} {lex.greeting} · {curLesson.expectedOutputs.join(', ')}</p>
      <div class="cmd-buttons">{#each tiles as tl (tl.id)}<button type="button" onclick={() => { chosenTiles = [...chosenTiles, tl]; }}>{tl.emoji} {tl.label}</button>{/each}<button type="button" onclick={() => { chosenTiles = []; lessonStatus = null; }}><RotateCcw size={14} /></button></div>
      <div class="queue-box">{#each chosenTiles as tl, i (i)}<span class="q-chip">{tl.label}</span>{/each}</div>
      <button type="button" class="run-btn" onclick={() => { const res = verifyKidLesson(curLesson, chosenTiles.map((x) => x.code), dialectState); lessonStatus = { ok: res.ok, msg: res.ok ? lex.winWord : (res.error || 'Retry') }; if (res.ok) earnStar(); else playFeedbackTone('err'); }}>{t(locale, 'run')}</button>
      {#if lessonStatus}<div class={'status-msg ' + (lessonStatus.ok ? 'ok' : 'fail')}>{lessonStatus.msg}</div>{/if}
    </div>
  {/if}
</section>
<style>
  .kid-panel { border: 1px solid var(--border); border-radius: 12px; background: var(--surface); padding: 14px; display: flex; flex-direction: column; gap: 12px; }
  .kid-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding-bottom: 10px; border-bottom: 1px solid var(--border); }
  .kid-tabs, .band-group, .kid-meta { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .star-pill { display: inline-flex; align-items: center; gap: 4px; padding: 4px 9px; border-radius: 8px; background: var(--primary-soft); color: var(--primary); font-size: 0.8rem; font-weight: 700; }
  .kid-tabs button, .band-group button, .mission-select button, .cmd-buttons button, .add-btn { min-height: 36px; padding: 0 11px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
  .kid-tabs button.active, .band-group button.active, .mission-select button.active { border-color: var(--primary); background: var(--primary-soft); color: var(--primary); }
  .robot-layout, .blocks-split { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
  .mission-select { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
  .board { display: grid; gap: 6px; background: var(--bg); padding: 8px; border-radius: 10px; border: 1px solid var(--border); }
  .cell { aspect-ratio: 1; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); display: flex; align-items: center; justify-content: center; font-size: 1.1rem; }
  .cell-bot { background: var(--primary-soft); border-color: var(--primary); }
  .cell-star { background: rgb(254, 249, 195); } .cell-collected { background: var(--success-soft); } .cell-rock { background: var(--surface-muted); }
  .robot-controls, .blocks-layout, .game-box { display: flex; flex-direction: column; gap: 10px; }
  .hint-line, .muted { margin: 0; font-size: 0.84rem; color: var(--text-muted); }
  .cmd-buttons, .blocks-toolbar, .trace-strip, .vault-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; }
  .queue-box { min-height: 52px; padding: 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); display: flex; flex-wrap: wrap; gap: 6px; }
  .q-chip { padding: 4px 8px; border-radius: 6px; background: var(--primary-soft); color: var(--primary); font-size: 0.78rem; font-weight: 600; }
  .status-msg { display: flex; align-items: center; gap: 8px; padding: 10px; border-radius: 8px; font-size: 0.86rem; font-weight: 600; }
  .status-msg.ok { background: var(--success-soft); color: var(--success); } .status-msg.fail { background: var(--danger-soft); color: var(--danger); }
  .run-btn { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border: 0; border-radius: 8px; background: var(--primary); color: rgb(255,255,255); font: inherit; font-size: 0.84rem; font-weight: 700; cursor: pointer; }
  .block-list, .cards-grid { display: flex; flex-direction: column; gap: 8px; }
  .cards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
  .block-card, .game-card { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); font-size: 0.82rem; }
  .game-card { flex-direction: column; align-items: flex-start; }
  .del-btn { width: 32px; height: 32px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text-muted); cursor: pointer; }
  .generated-box { border: 1px solid var(--border); border-radius: 8px; background: var(--bg); overflow: hidden; }
  .gen-head { display: flex; align-items: center; gap: 6px; padding: 8px 12px; border-bottom: 1px solid var(--border); background: var(--surface-muted); font-size: 0.82rem; font-weight: 600; }
  .generated-box pre { margin: 0; padding: 12px; font-size: 0.86rem; line-height: 1.6; overflow: auto; }
  .vault-row input { width: 84px; height: 36px; padding: 0 8px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); color: var(--text); }
  @media (max-width: 820px) { .robot-layout, .blocks-split { grid-template-columns: 1fr; } }
</style>
