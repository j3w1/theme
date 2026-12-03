import { J3w1Element } from '../element.js';
export declare class J3w1Scrollbar extends J3w1Element { static readonly componentId: 'scrollbar'; static readonly version: '4.0.0';
  refresh(): void;
  focus(options?: FocusOptions): void;
}
declare global { interface HTMLElementTagNameMap { 'j3w1-scrollbar': J3w1Scrollbar; } }
