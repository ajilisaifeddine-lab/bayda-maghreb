<script lang="ts">
  import Play from '@lucide/svelte/icons/play';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
  import AlertCircle from '@lucide/svelte/icons/alert-circle';
  import Code2 from '@lucide/svelte/icons/code-2';
  import {
    buildKidStarterBlocks,
    buildCodeFromKidBlocks,
    getRobotMissionsForBand,
    simulateRobotRun,
    type KidBand,
    type KidBlockStep,
    type RobotCommand
  } from '../../../web-lab/kid-engine.js';
  import type { DialectState } from '../../../web-lab/engine.js';
  import type { UiLocale } from '../lib/dialectsMeta';

  interface Props {
    dialectId: string;
    dialectName: string;
    dialectSource: 'downloaded' | 'example' | 'none';
    keywords: Record<string, string>;
    vocabulary: Record<string, string>;
    locale: UiLocale;
    onRunGeneratedCode: (generatedCode: string) => void;
  }

  let {
    dialectId,
    dialectName,
    dialectSource,
    keywords,
    vocabulary,
    locale,
    onRunGeneratedCode
  }: Props = $props();

  let kidTab = $state<'robot' | 'blocks'>('robot');
  let band = $state<KidBand>('6-7');
  let missionIdx = $state(0);
  let robotQueue = $state<RobotCommand[]>([]);
  let blocks = $state<KidBlockStep[]>([]);

  let dialectState = $derived<DialectState>({
    id: dialectId,
    source: dialectSource,
    keywords,
    vocabulary
  });

  let missions = $derived(getRobotMissionsForBand(band));
  let activeMission = $derived(missions[missionIdx] ?? missions[0]);
  let simResult = $derived(simulateRobotRun(robotQueue, activeMission));
  let generatedCode = $derived(buildCodeFromKidBlocks(blocks, keywords));

  $effect(() => {
    blocks = buildKidStarterBlocks(band, dialectState, locale);
  });

  $effect(() => {
    if (missionIdx >= missions.length) missionIdx = 0;
  });

  function addRobotCmd(cmd: RobotCommand) {
    if (robotQueue.length >= 16) return;
    robotQueue = [...robotQueue, cmd];
  }

  function addSimpleBlock(kind: 'say' | 'move' | 'jump') {
    const id = 'kb-' + Date.now() + '-' + blocks.length;
    const payload = kind === 'say' ? 'Salam!' : kind === 'move' ? 'خطوة' : 'قفزة';
    blocks = [...blocks, { id, kind, payload, steps: 1 }];
  }

  function removeBlock(id: string) {
    blocks = blocks.filter((b) => b.id !== id);
  }

  const dirLabels = ['أعلى', 'يمين', 'أسفل', 'يسار'];
  const cmdLabels: Record<RobotCommand, string> = {
    forward: 'تقدّم',
    right: 'انعطف يمين',
    left: 'انعطف يسار',
    collect: 'التقط النجمة',
    up: 'أعلى',
    down: 'أسفل',
    dir_right: 'يمين',
    dir_left: 'يسار'
  };

  function cellType(cx: number, cy: number): 'bot' | 'rock' | 'star' | 'collected' | 'empty' {
    if (simResult.finalX === cx && simResult.finalY === cy) return 'bot';
    if (activeMission.rocks.some((r) => r.x === cx && r.y === cy)) return 'rock';
    if (activeMission.stars.some((s) => s.x === cx && s.y === cy)) {
      return simResult.collectedKeys.includes(`${cx},${cy}`) ? 'collected' : 'star';
    }
    return 'empty';
  }
</script>

<section class="kid-panel" aria-label="استوديو الأطفال التفاعلي">
  <div class="kid-head">
    <div class="kid-tabs" role="tablist">
      <button type="button" role="tab" class:active={kidTab === 'robot'} onclick={() => (kidTab = 'robot')}>
        مهام الروبوت التفاعلية
      </button>
      <button type="button" role="tab" class:active={kidTab === 'blocks'} onclick={() => (kidTab = 'blocks')}>
        باني الكتل بلهجة {dialectName}
      </button>
    </div>

    <div class="band-group" role="group" aria-label="الفئة العمرية">
      <button type="button" class:active={band === '4-5'} onclick={() => (band = '4-5')}>4-5 سنوات</button>
      <button type="button" class:active={band === '6-7'} onclick={() => (band = '6-7')}>6-7 سنوات</button>
      <button type="button" class:active={band === '8-9'} onclick={() => (band = '8-9')}>8-9 سنوات</button>
    </div>
  </div>

  {#if kidTab === 'robot'}
    <div class="robot-layout">
      <div class="grid-box">
        <div class="mission-select">
          {#each missions as m, i (m.id)}
            <button
              type="button"
              class:active={missionIdx === i}
              onclick={() => { missionIdx = i; robotQueue = []; }}
            >
              مهمة {i + 1}
            </button>
          {/each}
        </div>

        <div class="board" style={`grid-template-columns: repeat(${activeMission.size}, 1fr);`}>
          {#each Array.from({ length: activeMission.size * activeMission.size }, (_, idx) => idx) as idx (idx)}
            {@const cx = idx % activeMission.size}
            {@const cy = Math.floor(idx / activeMission.size)}
            {@const kind = cellType(cx, cy)}
            <div class={`cell cell-${kind}`}>
              {#if kind === 'bot'}
                <span class="bot-badge">روبوت ({dirLabels[simResult.finalDir]})</span>
              {:else if kind === 'star'}
                <span class="star-badge">نجمة</span>
              {:else if kind === 'collected'}
                <span class="done-badge">تم</span>
              {:else if kind === 'rock'}
                <span class="rock-badge">صخرة</span>
              {/if}
            </div>
          {/each}
        </div>
      </div>

      <div class="robot-controls">
        <p class="hint-line">التلميح: <span dir="ltr">{activeMission.titleHint}</span></p>

        <div class="cmd-buttons">
          <button type="button" onclick={() => addRobotCmd('forward')}>تقدّم</button>
          <button type="button" onclick={() => addRobotCmd('left')}>انعطف يسار</button>
          <button type="button" onclick={() => addRobotCmd('right')}>انعطف يمين</button>
          <button type="button" onclick={() => addRobotCmd('collect')}>التقط النجمة</button>
          <button type="button" class="reset-btn" onclick={() => (robotQueue = [])}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>مسح</span>
          </button>
        </div>

        <div class="queue-box">
          {#if robotQueue.length === 0}
            <span class="muted">اضغط على أوامر الحركة لتوجيه الروبوت نحو النجوم دون الاصطدام بالصخور.</span>
          {:else}
            {#each robotQueue as cmd, i (i)}
              <span class="q-chip">{i + 1}. {cmdLabels[cmd]}</span>
            {/each}
          {/if}
        </div>

        {#if simResult.solved}
          <div class="status-msg ok" role="status">
            <CheckCircle2 size={17} aria-hidden="true" />
            <span>أحسنت! جمع الروبوت كل النجوم بنجاح.</span>
          </div>
        {:else if simResult.hitRock || simResult.outOfBounds}
          <div class="status-msg fail" role="status">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{simResult.hitRock ? 'اصطدم الروبوت بصخرة — جرّب مساراً آخر.' : 'خرج الروبوت عن حدود اللوحة.'}</span>
          </div>
        {/if}
      </div>
    </div>
  {:else}
    <div class="blocks-layout">
      <div class="blocks-toolbar">
        <button type="button" class="add-btn" onclick={() => addSimpleBlock('say')}>+ قول رسالة</button>
        <button type="button" class="add-btn" onclick={() => addSimpleBlock('move')}>+ تحرك</button>
        <button type="button" class="add-btn" onclick={() => addSimpleBlock('jump')}>+ قفزة</button>
        <button type="button" class="run-btn" onclick={() => onRunGeneratedCode(generatedCode)}>
          <Play size={15} aria-hidden="true" />
          <span>توليد وتشغيل الكود</span>
        </button>
      </div>

      <div class="blocks-split">
        <div class="block-list">
          {#each blocks as b (b.id)}
            <div class="block-card">
              <div>
                <strong>{b.kind.toUpperCase()}</strong>
                <span>{b.payload}</span>
              </div>
              <button type="button" class="del-btn" aria-label="حذف" onclick={() => removeBlock(b.id)}>
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          {/each}
        </div>

        <div class="generated-box">
          <div class="gen-head">
            <Code2 size={15} aria-hidden="true" />
            <span>الشيفرة المولّدة بلهجة {dialectName}</span>
          </div>
          <pre class="code-font" dir={dialectId.endsWith('-arab') ? 'rtl' : 'ltr'}>{generatedCode}</pre>
        </div>
      </div>
    </div>
  {/if}
</section>

<style>
  .kid-panel {
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .kid-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border);
  }

  .kid-tabs,
  .band-group {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .kid-tabs button,
  .band-group button,
  .mission-select button,
  .cmd-buttons button,
  .add-btn {
    height: 34px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    color: var(--text);
    font: inherit;
    font-size: 0.83rem;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .kid-tabs button.active,
  .band-group button.active,
  .mission-select button.active {
    border-color: var(--primary);
    background: var(--primary-soft);
    color: var(--primary);
  }

  .robot-layout {
    display: grid;
    grid-template-columns: 320px 1fr;
    gap: 16px;
    align-items: start;
  }

  .mission-select {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }

  .board {
    display: grid;
    gap: 6px;
    background: var(--bg);
    padding: 8px;
    border-radius: 10px;
    border: 1px solid var(--border);
  }

  .cell {
    aspect-ratio: 1;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--surface);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.75rem;
    font-weight: 700;
    text-align: center;
    padding: 4px;
  }

  .cell-bot {
    background: var(--primary-soft);
    border-color: var(--primary);
    color: var(--primary);
  }

  .cell-star {
    background: #fef9c3;
    color: #92400e;
  }

  .cell-collected {
    background: var(--success-soft);
    color: var(--success);
  }

  .cell-rock {
    background: var(--surface-muted);
    color: var(--text-muted);
  }

  .robot-controls {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .hint-line {
    margin: 0;
    font-size: 0.86rem;
    color: var(--text-muted);
  }

  .cmd-buttons {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .queue-box {
    min-height: 68px;
    padding: 10px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .q-chip {
    padding: 4px 10px;
    border-radius: 6px;
    background: var(--primary-soft);
    color: var(--primary);
    font-size: 0.8rem;
    font-weight: 600;
  }

  .muted {
    font-size: 0.83rem;
    color: var(--text-muted);
  }

  .status-msg {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 8px;
    font-size: 0.88rem;
    font-weight: 600;
  }

  .status-msg.ok {
    background: var(--success-soft);
    color: var(--success);
  }

  .status-msg.fail {
    background: var(--danger-soft);
    color: var(--danger);
  }

  .blocks-toolbar {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 10px;
  }

  .run-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 36px;
    padding: 0 14px;
    border: 0;
    border-radius: 8px;
    background: var(--primary);
    color: #fff;
    font: inherit;
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
  }

  .blocks-split {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .block-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .block-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    font-size: 0.84rem;
  }

  .block-card strong {
    color: var(--primary);
    margin-inline-end: 8px;
  }

  .del-btn {
    width: 30px;
    height: 30px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--text-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .generated-box {
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--bg);
    overflow: hidden;
  }

  .gen-head {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--border);
    background: var(--surface-muted);
    font-size: 0.82rem;
    font-weight: 600;
  }

  .generated-box pre {
    margin: 0;
    padding: 12px;
    font-size: 0.86rem;
    line-height: 1.6;
    overflow: auto;
  }

  @media (max-width: 820px) {
    .robot-layout,
    .blocks-split {
      grid-template-columns: 1fr;
    }
  }
</style>
