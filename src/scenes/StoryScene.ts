import Phaser from 'phaser';
import { floor, label } from '../core/ui.ts';
import { LAYERS, STORY } from '../data/index.ts';
import type { HeroKey } from '../types.ts';
import { playMusic, sfx } from '../core/audio.ts';

// Intro and outro from story.json, one page at a time. Any key or click: next page
// (or the rest of the text at once while it is still typing). ESC skips all of it.

interface Page {
  speaker: string;
  text: string;
  guideStage?: number;
}

const TYPE_MS = 22; // per letter

export class StoryScene extends Phaser.Scene {
  private pages: Page[] = [];
  private index = 0;
  private next = 'game';
  private nextData: object = {};
  private text!: Phaser.GameObjects.Text;
  private guide!: Phaser.GameObjects.Sprite;
  private nameText!: Phaser.GameObjects.Text;
  private typing: Phaser.Time.TimerEvent | null = null;
  private full = '';
  private leaving = false;

  constructor() {
    super('story');
  }

  init(data: { part: 'intro' | 'outro'; hero: HeroKey; next: string; nextData: object }): void {
    const part = STORY[data.part];
    const heroLine = (STORY.intro.heroLines as Record<string, string>)[data.hero] ?? '';
    this.pages = part.pages.map((p) => ({ ...p, text: p.text.replace('{heroLine}', heroLine) }));
    this.next = data.next;
    this.nextData = data.nextData;
    this.index = 0;
    this.leaving = false;
  }

  create(): void {
    const { width, height } = this.scale;
    const outro = this.next === 'results';
    playMusic(this, outro ? 'amb-volcano' : 'amb-shop');
    const layer = LAYERS[outro ? LAYERS.length - 1 : 0];
    floor(this, width, height, 5, 0, layer.floor, layer.floorWeights);
    this.add.rectangle(0, 0, width, height, 0x0d0812, 0.8).setOrigin(0);

    this.add.rectangle(width / 2, 520, 1080, 230, 0x140c1c, 0.95).setStrokeStyle(3, 0x45304f);
    this.guide = this.add.sprite(width / 2, 380, 'guide').setScale(9).setOrigin(0.5, 0.9).setVisible(false);
    this.nameText = label(this, 130, 430, '', 20, '#ffb347').setOrigin(0, 0.5);
    this.text = this.add
      .text(130, 460, '', { fontFamily: '"Courier New", monospace', fontSize: '24px', fontStyle: 'bold', color: '#f4ecdc', wordWrap: { width: 1020 }, lineSpacing: 6 })
      .setOrigin(0, 0);
    label(this, width / 2, 680, 'any key - next      ESC - skip', 16, '#6a5a78');

    this.show();
    const kb = this.input.keyboard!;
    kb.on('keydown', (e: KeyboardEvent) => (e.key === 'Escape' ? this.leave() : this.advance()));
    this.input.on('pointerdown', () => this.advance());
    this.events.once('shutdown', () => {
      kb.removeAllListeners();
      this.input.removeAllListeners();
    });
  }

  private show(): void {
    const p = this.pages[this.index];
    const isGuide = p.speaker === 'guide';
    this.guide.setVisible(isGuide);
    if (isGuide) this.guide.play(`guide-${p.guideStage ?? 0}`);
    this.nameText.setText(isGuide ? 'The Guide' : '');
    this.text.setColor(isGuide ? '#ffd08a' : '#f4ecdc');
    this.full = isGuide ? `"${p.text}"` : p.text;
    sfx(this, 'page');
    this.text.setText('');
    let n = 0;
    this.typing?.remove();
    this.typing = this.time.addEvent({
      delay: TYPE_MS,
      repeat: this.full.length - 1,
      callback: () => {
        n += 1;
        this.text.setText(this.full.slice(0, n));
        if (n >= this.full.length) this.typing = null;
      },
    });
  }

  private advance(): void {
    if (this.typing) {
      this.typing.remove();
      this.typing = null;
      this.text.setText(this.full);
      return;
    }
    this.index += 1;
    if (this.index >= this.pages.length) this.leave();
    else this.show();
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(this.next, this.nextData));
  }
}
