import EditorWorker from './editorWorker?sharedworker&url';
import EditorStyles from './assets/editor.module.css';
import { isDelimiter, el, getCursor } from './utils';
import type { Cursor } from './utils';
import { MAX_SUGGESTION_VIEW_ROW } from './constants';

interface EditorStateV1 {
    text: string;
    selectionStart: number;
    selectionEnd: number;
    scrollTop: number;
    scrollLeft: number;
}

function isValidEditorStateV1(obj: unknown): obj is EditorStateV1 {
    return (obj !== null) && (typeof obj === 'object') && ('text' in obj) && ('selectionStart' in obj) && ('selectionEnd' in obj) && ('scrollTop' in obj) && ('scrollLeft' in obj);
}

interface EditorStateV2 {
    text: string;
    selectionStart: number;
    selectionEnd: number;
    scrollTop: number;
    scrollLeft: number;
    tabs: Array<EditorTabStateV2>;
    current: number;
}

interface EditorTabStateV2 {
    name: string;
    text: string;
    selectionStart: number;
    selectionEnd: number;
    scrollTop: number;
    scrollLeft: number;
}

function isValidEditorStateV2(obj: unknown): obj is EditorStateV2 {
    return (obj !== null) && (typeof obj === 'object') && ('text' in obj) && ('selectionStart' in obj) && ('selectionEnd' in obj) && ('scrollTop' in obj) && ('scrollLeft' in obj) && ('tabs' in obj);
}

class BaseState<T> {
    _value: T;
    _dirty: boolean;
    constructor(value: T, dirty = false) {
        this._value = value;
        this._dirty = dirty;
    }
    update(newValue: T, dirty = true, force = false) {
        if (this._value !== newValue || force) {
            this._value = newValue;
            this._dirty = dirty;
        }
    }
    complete() {
        this._dirty = false;
    }
    get value(): T {
        return this._value;
    }
    get dirty(): boolean {
        return this._dirty;
    }
}

class ValueState extends BaseState<string> {
    constructor() {
        super('');
    }
}

class SizeState {
    _width: BaseState<number>;
    _height: BaseState<number>;
    constructor(width: number = 0, height: number = 0, dirty: boolean = false) {
        this._width = new BaseState<number>(width, dirty);
        this._height = new BaseState<number>(height, dirty);
    }
    update(newWidth: number, newHeight: number) {
        this._width.update(newWidth);
        this._height.update(newHeight);
    }
    updateWidth(newWidth: number, dirty: boolean = false) {
        this._width.update(newWidth, dirty);
    }
    updateHeight(newHeight: number, dirty: boolean = false) {
        this._height.update(newHeight, dirty);
    }
    complete() {
        this._width.complete();
        this._height.complete();
    }
    get width(): number {
        return this._width.value;
    }
    get height(): number {
        return this._height.value;
    }
    get dirty(): boolean {
        return this._width.dirty || this._height.dirty;
    }
}

class ScrollPositionState {
    _top: BaseState<number>;
    _left: BaseState<number>;
    constructor(top: number = 0, left: number = 0, dirtyTop: boolean = false, dirtyLeft: boolean = false) {
        this._top = new BaseState<number>(top, dirtyTop);
        this._left = new BaseState<number>(left, dirtyLeft);
    }
    update(newTop: number, newLeft: number, force: boolean = false) {
        this.updateTop(newTop, force);
        this.updateLeft(newLeft, force);
    }
    updateTop(newTop: number, force: boolean = false) {
        this._top.update(newTop, true, force);
    }
    updateLeft(newLeft: number, force: boolean = false) {
        this._left.update(newLeft, true, force);
    }
    reset() {
        this._top._dirty = true;
        this._left._dirty = true;
    }
    complete() {
        this.completeTop();
        this.completeLeft();
    }
    completeTop() {
        this._top.complete();
    }
    completeLeft() {
        this._left.complete();
    }
    get top(): number {
        return this._top.value;
    }
    get left(): number {
        return this._left.value;
    }
    get dirtyTop(): boolean {
        return this._top.dirty;
    }
    get dirtyLeft(): boolean {
        return this._left.dirty;
    }
}

class SelectionState {
    _position: number;
    _column: number;
    _row: number;
    _dirty: boolean;
    constructor() {
        this._position = 0;
        this._column = 0;
        this._row = 0;
        this._dirty = false;
    }
    update(cursor: Cursor) {
        this._dirty = this._position !== cursor.position;
        this._position = cursor.position;
        this._column = cursor.column;
        this._row = cursor.row;
    }
    complete() {
        this._dirty = false;
    }
    get position(): number {
        return this._position;
    }
    get column(): number {
        return this._column;
    }
    get row(): number {
        return this._row;
    }
    get dirty(): boolean {
        return this._dirty;
    }
}

// class TextareaState {
//     _value: BaseState<string>;
//     _selectionStart: SelectionState;
//     _selectionEnd: SelectionState;
//     _scrollSize: SizeState;
//     _clientSize: SizeState;
//     _scrollPosition: ScrollPositionState;
//     constructor() {
//         this._value = new BaseState<string>('');
//         this._selectionStart = new SelectionState();
//         this._selectionEnd = new SelectionState();
//         this._scrollSize = new SizeState();
//         this._clientSize = new SizeState();
//         this._scrollPosition = new ScrollPositionState();
//     }
//     get value(): BaseState<string> {
//         return this._value;
//     }
//     get selectionStart(): SelectionState {
//         return this._selectionStart;
//     }
//     get selectionEnd(): SelectionState {
//         return this._selectionEnd;
//     }
//     get scrollSize(): SizeState {
//         return this._scrollSize;
//     }
//     get clientSize(): SizeState {
//         return this._clientSize;
//     }
//     get scrollPosition(): ScrollPositionState {
//         return this._scrollPosition;
//     }
// }

interface TabData {
    name: string;
    text: string;
    selectionStart: number;
    selectionEnd: number;
    scrollTop: number;
    scrollLeft: number;
}

class TabState {
    _tabs: Array<TabData>;
    _current: number;
    _visible: boolean;
    _dirtyName: boolean;
    _dirtyVisible: boolean;
    constructor() {
        this._tabs = new Array<TabData>({
            name: '--- default ---',
            text: '',
            selectionStart: 0,
            selectionEnd: 0,
            scrollTop: 0,
            scrollLeft: 0,
        });
        this._current = 0;
        this._visible = false;
        this._dirtyName = false;
        this._dirtyVisible = false;
    }
    update(tabs: Array<TabData>, current: number) {
        this._tabs = tabs;
        this._current = current;
        this._dirtyName = true;
    }
    updateName() {
        this._dirtyName = true;
    }
    updateVisible(newValue: boolean) {
        if (this._visible !== newValue) {
            this._visible = newValue;
            this._dirtyVisible = true;
        }
    }
    complete() {
        this._dirtyName = false;
        this._dirtyVisible = false;
    }
    get current(): number {
        return this._current;
    }
    set current(newValue: number) {
        this._current = newValue;
    }
    get name(): string {
        if (0 <= this._current && this._current < this._tabs.length) {
            return this._tabs[this._current].name;
        }
        return '';
    }
    get visible(): boolean {
        return this._visible;
    }
    get dirtyName(): boolean {
        return this._dirtyName;
    }
    get dirtyVisible(): boolean {
        return this._dirtyVisible;
    }
    getTabs(): Array<TabData> {
        return this._tabs;
    }
    getTab(tabno: number): TabData | undefined {
        if (0 <= tabno && tabno < this._tabs.length) {
            return this._tabs[tabno];
        }
        return undefined;
    }
    storeTab(tabno: number, name: string, text: string, selectionStart: number, selectionEnd: number, scrollTop: number, scrollLeft: number) {
        if (0 <= tabno && tabno < this._tabs.length) {
            const tab = this._tabs[tabno];
            tab.name = name;
            tab.text = text;
            tab.selectionStart = selectionStart;
            tab.selectionEnd = selectionEnd;
            tab.scrollTop = scrollTop;
            tab.scrollLeft = scrollLeft;
        }
    }
    storeName(tabno: number, name: string) {
        if (0 <= tabno && tabno < this._tabs.length) {
            if (this._tabs[tabno].name !== name) {
                this._tabs[tabno].name = name;
            }
        }
    }
    appendTab() {
        this._tabs.push({
            name: '--- new ---',
            text: '',
            selectionStart: 0,
            selectionEnd: 0,
            scrollTop: 0,
            scrollLeft: 0,
        });
        this._current = this._tabs.length - 1;
    }
    removeTab() {
        if (1 < this._tabs.length && 0 <= this._current && this._current < this._tabs.length) {
            this._tabs.splice(this._current, 1);
            this._current = Math.min(this._current, this._tabs.length - 1);
        }
    }
    getDowndownContent(): string {
        return this._tabs.map((tab, index) => `<option value="${index}">${tab.name}</option>`).join('');
    }
}

class HeaderViewState extends BaseState<string> {
    constructor() {
        super('');
    }
}

interface RowPosition {
    top: number;
    bottom: number;
}

class LinenoViewState {
    _content: string;
    _dirty: boolean;
    _rows: Array<RowPosition>;
    constructor() {
        this._content = '';
        this._dirty = false;
        this._rows = new Array<RowPosition>();
    }
    update(content: string) {
        if (this._content !== content) {
            this._content = content;
            this._dirty = true;
        }
    }
    complete() {
        this._dirty = false;
    }
    get content(): string {
        return this._content;
    }
    get dirty(): boolean {
        return this._dirty;
    }
    reflectContent(element: HTMLElement) {
        element.innerHTML = this._content;
        const spans = element.querySelectorAll('span');
        const spansLen = spans.length;
        const result = new Array<RowPosition>;
        for (let i = 0; i < spansLen; i++) {
            const e = spans[i];
            result.push({top: e.offsetTop, bottom: e.offsetTop + e.offsetHeight});
        }
        this._rows = result;
    }
    getViewportTopAtRow(row: number, def: number = NaN): number {
        if (0 <= row && row < this._rows.length) {
            return this._rows[row].top;
        }
        return def;
    }
    getViewportBottomAtRow(row: number, def: number = NaN): number {
        if (0 <= row && row < this._rows.length) {
            return this._rows[row].bottom;
        }
        return def;
    }
    getStartRowAtViewportTop(viewportTop: number): number {
        return Math.max(0, this._rows.findIndex(v => viewportTop < v.bottom));
    }
    getEndRowAtViewportBottom(viewportBottom: number): number {
        return Math.max(0, this._rows.findLastIndex(v => v.top < viewportBottom));
    }
}

class HighlightViewState {
    _content: string;
    _rows: Array<string>;
    _viewport_top: number;
    _viewport_bottom: number;
    _viewport_top_row: number;
    _viewport_bottom_row: number;
    _dirty: boolean;
    constructor() {
        this._content = '';
        this._rows = new Array<string>();
        this._viewport_top = 0;
        this._viewport_bottom = 0;
        this._viewport_top_row = 0;
        this._viewport_bottom_row = 0;
        this._dirty = false;
    }
    updateContent(content: string) {
        this._content = content;
        this._rows = content.split('\n');
        this._dirty = true;
    }
    updateViewport(top: number, bottom: number) {
        if (this._viewport_top !== top || this._viewport_bottom !== bottom) {
            this._viewport_top = top;
            this._viewport_bottom = bottom;
        }
    }
    updateViewportRow(start: number, end: number) {
        if (this._viewport_top_row !== start || this._viewport_bottom_row !== end) {
            this._viewport_top_row = start;
            this._viewport_bottom_row = end;
            this._dirty = true;
        }
    }
    complete() {
        this._dirty = false;
    }    
    get dirty(): boolean {
        return this._dirty;
    }
    reflectContent(element: HTMLElement) {
        element.innerHTML = this._rows.slice(this._viewport_top_row, this._viewport_bottom_row + 1).join('\n');
    }
}

class SuggestionViewState {
    _content: string;
    _visible: boolean;
    _dirty: boolean;
    constructor() {
        this._content = '';
        this._visible = false;
        this._dirty = false;
    }
    updateContent(content: string) {
        if (this._content !== content) {
            this._content = content;
            this._visible = content.length !== 0;
            this._dirty = true;
        }
    }
    complete() {
        this._dirty = false;
    }    
    get content(): string {
        return this._content;
    }
    get visible(): boolean {
        return this._visible;
    }
    set visible(newValue: boolean) {
        if (this._visible !== newValue) {
            this._visible = newValue;
            this._dirty = true;
        }
    }
    get dirty(): boolean {
        return this._dirty;
    }
}

export class Editor extends HTMLElement {
    // containor
    private container: HTMLElement | undefined;
    // header view
    private headerViewTabInput: HTMLInputElement | undefined;
    private headerViewTabDropdown: HTMLButtonElement | undefined;
    private headerViewTabDropdownListenerClick: (event: MouseEvent) => void;
    private headerViewTabSelect: HTMLSelectElement | undefined;
    private headerViewTabSelectListenerChange: (event: Event) => void;
    private headerViewTabAdd: HTMLButtonElement | undefined;
    private headerViewTabAddListenerClick: (event: MouseEvent) => void;
    private headerViewTabDel: HTMLButtonElement | undefined;
    private headerViewTabDelListenerClick: (event: MouseEvent) => void;
    private headerViewSelect: HTMLSelectElement | undefined;
    private headerViewListenerChange: (event: Event) => void;
    private headerViewTabState: TabState;
    private headerViewState: HeaderViewState;
    // lineno view
    private linenoView: HTMLElement | undefined;
    private linenoViewPre: HTMLElement | undefined;
    private linenoViewCode: HTMLElement | undefined;
    private linenoViewState: LinenoViewState;
    // body containor
    // highlight view
    private highlightView: HTMLElement | undefined;
    private highlightViewPre: HTMLElement | undefined;
    private highlightViewCode: HTMLElement | undefined;
    private highlightViewState: HighlightViewState;
    // textarea
    private textarea: HTMLTextAreaElement | undefined;
    private textareaListenerKeydown: (event: KeyboardEvent) => void;
    private textareaListenerInput: (event: InputEvent) => void;
    private textareaListenerScroll: (event: Event) => void;
    private textareaResizeObserver: ResizeObserver;
    private textareaListenerSelectionchange: (event: Event) => void;
    private textareaValueState: ValueState;
    private textareaSelectionStartState: SelectionState;
    private textareaSelectionEndState: SelectionState;
    private textareaScrollSizeState: SizeState;
    private textareaClientSizeState: SizeState;
    private textareaScrollPositionState: ScrollPositionState;
    // suggestion view
    private suggestionView: HTMLElement | undefined;
    private suggestionViewSelect: HTMLSelectElement | undefined;
    private suggestionViewListenerKeydown: (event: KeyboardEvent) => void;
    private suggestionViewState: SuggestionViewState;
    // document
    private documentListenerClick: (event: MouseEvent) => void;
    // worker
    private worker: SharedWorker | undefined;
    // tick animation frame
    private tickAnimationFrameID: number;
    // created elements
    private createdElements: boolean = false;
    // connected
    private connected: boolean = false;

    // constructor

    constructor() {
        super();
        // initialize container
        // initialize header view
        this.headerViewTabDropdownListenerClick = e => this.handleHeaderViewTabDropdownClick(e);
        this.headerViewTabSelectListenerChange = e => this.handleHeaderViewTabSelectChange(e);
        this.headerViewTabAddListenerClick = e => this.handleHeaderViewTabAddClick(e);
        this.headerViewTabDelListenerClick = e => this.handleHeaderViewTabDelClick(e);
        this.headerViewTabState = new TabState();
        this.headerViewListenerChange = e => this.handleHeaderViewChange(e);
        this.headerViewState = new HeaderViewState();
        // initialize lineno view
        this.linenoViewState = new LinenoViewState();
        // initialize body container
        // initialize highlight view
        this.highlightViewState = new HighlightViewState();
        // initialize textarea
        this.textareaListenerKeydown = e => this.handleTextareaKeyDown(e);
        this.textareaListenerInput = e => this.handleTextareaInput(e);
        this.textareaListenerScroll = e => this.handleTextareaScroll(e);
        this.textareaResizeObserver = new ResizeObserver(e => this.handleTextareaReSize(e));
        this.textareaListenerSelectionchange = e => this.handleTextareaSelectionchange(e);
        this.textareaValueState = new ValueState();
        this.textareaSelectionStartState = new SelectionState();
        this.textareaSelectionEndState = new SelectionState();
        this.textareaScrollSizeState = new SizeState();
        this.textareaClientSizeState = new SizeState();
        this.textareaScrollPositionState = new ScrollPositionState();
        // initialize suggestion view
        this.suggestionViewListenerKeydown = e => this.handleSuggestionViewKeyDown(e);
        this.suggestionViewState = new SuggestionViewState();
        // common
        this.documentListenerClick = e => this.handleDocumentClick(e);
        // initialize animation frame
        this.tickAnimationFrameID = 0;
        // initialize created elemtnts
        this.createdElements = false;
        // initialize connected
        this.connected = false;
    }

    // Web Components - lifecycle callbacks

    public connectedCallback() {
        // Implemented using Light DOM.
        if (!this.createdElements) {
            // create container
            this.container = el('div', EditorStyles.container, undefined, [
                // create header view
                el('div', EditorStyles.headerView, undefined, [
                    el('div', undefined, undefined, [
                        (this.headerViewTabInput = el('input', undefined, {'type': 'text'})),
                        (this.headerViewTabDropdown = el('button', undefined, undefined, ['▼'])),
                        (this.headerViewTabSelect = el('select', undefined, {'size': '5'})),
                    ]),
                    el('div', undefined, undefined, [
                        (this.headerViewTabAdd = el('button', undefined, undefined, ['＋'])),
                        (this.headerViewTabDel = el('button', undefined, undefined, ['－'])),
                    ]),
                    (this.headerViewSelect = el('select')),
                ]),
                // create lineno view
                (this.linenoView = el('div', EditorStyles.linenoView, undefined, [
                    (this.linenoViewPre = el('pre', undefined, undefined, [
                        (this.linenoViewCode = el('code')),
                    ])),
                ])),
                // create body container
                el('div', EditorStyles.bodyContainer, undefined, [
                    // create highlight view
                    (this.highlightView = el('div', EditorStyles.highlightView, undefined, [
                        (this.highlightViewPre = el('pre', undefined, undefined, [
                            (this.highlightViewCode = el('code')),
                        ])),
                    ])),
                    // create textarea
                    // - It seems data-capture-wheel="true" is required to capture wheel events in Node 2.0.
                    (this.textarea = el('textarea', 'comfy-multiline-input', {"autocapitalize": "off", "autocomplete": "off", "spellcheck": "false", "data-capture-wheel": "true"})),
                    // create suggestion view
                    (this.suggestionView = el('div', EditorStyles.suggestionView, undefined, [
                        (this.suggestionViewSelect = el('select', undefined, {'size': MAX_SUGGESTION_VIEW_ROW.toString()})),
                    ])),
                ]),
            ]);
            // mount container
            this.appendChild(this.container);
            // set created elements
            this.createdElements = true;            
        }
        // initialize suggestion view
        this.suggestionViewListenerKeydown = e => this.handleSuggestionViewKeyDown(e);
        this.suggestionViewState = new SuggestionViewState();
        // start worker
        this.worker = new SharedWorker(EditorWorker);
        this.worker.port.onmessage = e => this.handleWorkerMessage(e);
        // initialize animation frame
        this.tickAnimationFrameID = 0;
        // add event header view
        this.addHeaderViewEvents();
        // add event textarea
        this.addTextareaEvents();
        // add event suggestion view
        this.addSuggestionViewEvents();
        // add event document
        this.addDocumentEvents();
        // set connected
        this.connected = true;
        // reflect to textarea
        this.reflectToTextarea();
    }

    public disconnectedCallback() {
        // store current tab
        var tabNo = this.headerViewTabState.current;
        var tabName = (this.connected && this.headerViewTabInput) ? this.headerViewTabInput.value : this.headerViewTabState.name;
        var text = (this.connected && this.textarea) ? this.textarea.value : this.textareaValueState.value;
        var selectionStart = (this.connected && this.textarea) ? this.textarea.selectionStart : this.textareaSelectionStartState.position;
        var selectionEnd = (this.connected && this.textarea) ? this.textarea.selectionEnd : this.textareaSelectionEndState.position;
        var scrollTop = this.textareaScrollPositionState.top;
        var scrollLeft = this.textareaScrollPositionState.left;
        this.headerViewTabState.storeTab(tabNo, tabName, text, selectionStart, selectionEnd, scrollTop, scrollLeft);
        this.textareaValueState.update(text, false);
        // update scroll position when reconnected to the DOM
        this.textareaScrollPositionState.reset();
        // set connected
        this.connected = false;
        // close worker
        this.worker?.port.close();
        // remove event document
        this.removeDocumentEvents();
        // remove event suggestion view
        this.removeSuggestionViewEvents();
        // remove event textarea
        this.removeTextareaEvents();
        // remove event header view
        this.removeHeaderViewEvents();
    }

    // property

    get state(): string {
        // store current tab
        var tabNo = this.headerViewTabState.current;
        var tabName = (this.connected && this.headerViewTabInput) ? this.headerViewTabInput.value : this.headerViewTabState.name;
        var text = (this.connected && this.textarea) ? this.textarea.value : this.textareaValueState.value;
        var selectionStart = (this.connected && this.textarea) ? this.textarea.selectionStart : this.textareaSelectionStartState.position;
        var selectionEnd = (this.connected && this.textarea) ? this.textarea.selectionEnd : this.textareaSelectionEndState.position;
        var scrollTop = this.textareaScrollPositionState.top;
        var scrollLeft = this.textareaScrollPositionState.left;
        this.textareaValueState.update(text, false);
        this.headerViewTabState.storeTab(tabNo, tabName, text, selectionStart, selectionEnd, scrollTop, scrollLeft);
        // return state
        return JSON.stringify({
            text: text,
            selectionStart: selectionStart,
            selectionEnd: selectionEnd,
            scrollTop: scrollTop,
            scrollLeft: scrollLeft,
            tabs: this.headerViewTabState.getTabs(),
            current: tabNo,
        });
    }
    set state(newValue: string) {
        let state_obj: EditorStateV2 = {
            text: '',
            selectionStart: 0,
            selectionEnd: 0,
            scrollTop: 0,
            scrollLeft: 0,
            tabs: [{
                name: '--- default ---',
                text: '',
                selectionStart: 0,
                selectionEnd: 0,
                scrollTop: 0,
                scrollLeft: 0,
            }],
            current: 0,
        };
        // parse newValue
        try {
            const parse_obj = JSON.parse(newValue);
            if (isValidEditorStateV2(parse_obj)) {
                state_obj.text = parse_obj.text;
                state_obj.selectionStart = parse_obj.selectionStart;
                state_obj.selectionEnd = parse_obj.selectionEnd;
                state_obj.scrollTop = parse_obj.scrollTop;
                state_obj.scrollLeft = parse_obj.scrollLeft;
                state_obj.tabs = parse_obj.tabs;
                state_obj.current = parse_obj.current;
            } else if (isValidEditorStateV1(parse_obj)) {
                state_obj.text = parse_obj.text;
                state_obj.selectionStart = parse_obj.selectionStart;
                state_obj.selectionEnd = parse_obj.selectionEnd;
                state_obj.scrollTop = parse_obj.scrollTop;
                state_obj.scrollLeft = parse_obj.scrollLeft;
                state_obj.tabs[0].text = newValue;
                state_obj.tabs[0].selectionStart = parse_obj.selectionStart;
                state_obj.tabs[0].selectionEnd = parse_obj.selectionEnd;
                state_obj.tabs[0].scrollTop = parse_obj.scrollTop;
                state_obj.tabs[0].scrollLeft = parse_obj.scrollLeft;
            } else {
                state_obj.text = newValue;
                state_obj.tabs[0].text = newValue;
            }
        } catch {
            state_obj.text = newValue;
        }
        // update state
        this.textareaValueState.update(state_obj.text);
        this.textareaSelectionStartState.update(getCursor(state_obj.text, state_obj.selectionStart));
        this.textareaSelectionEndState.update(getCursor(state_obj.text, state_obj.selectionEnd));
        this.textareaScrollPositionState.update(state_obj.scrollTop, state_obj.scrollLeft);
        this.headerViewTabState.update(state_obj.tabs, state_obj.current);
        // reflect
        if (this.connected) {
            this.reflectToTextarea();
        }
    }

    // header view

    private addHeaderViewEvents() {
        this.headerViewTabDropdown!.addEventListener('click', this.headerViewTabDropdownListenerClick);
        this.headerViewTabSelect!.addEventListener('change', this.headerViewTabSelectListenerChange);
        this.headerViewTabAdd!.addEventListener('click', this.headerViewTabAddListenerClick);
        this.headerViewTabDel!.addEventListener('click', this.headerViewTabDelListenerClick);
        this.headerViewSelect!.addEventListener('change', this.headerViewListenerChange);
    }

    private removeHeaderViewEvents() {
        this.headerViewTabDropdown!.removeEventListener('click', this.headerViewTabDropdownListenerClick);
        this.headerViewTabSelect!.removeEventListener('change', this.headerViewTabSelectListenerChange);
        this.headerViewTabAdd!.removeEventListener('click', this.headerViewTabAddListenerClick);
        this.headerViewTabDel!.removeEventListener('click', this.headerViewTabDelListenerClick);
        this.headerViewSelect!.removeEventListener('change', this.headerViewListenerChange);
    }

    private visibleHeaderViewTabSelect() {
        if (!this.headerViewTabState.visible) {
            this.headerViewTabState.updateVisible(true);
            this.requestTickAnimationFrame();
        }
    }

    private hiddenHeaderViewTabSelect() {
        if (this.headerViewTabState.visible) {
            this.headerViewTabState.updateVisible(false);
            this.requestTickAnimationFrame();
        }
    }

    private storeTab(tabno: number) {
        this.headerViewTabState.storeTab(
            tabno,
            this.headerViewTabInput!.value,
            this.textarea!.value,
            this.textarea!.selectionStart,
            this.textarea!.selectionEnd,
            this.textareaScrollPositionState.top,
            this.textareaScrollPositionState.left);
    }

    private loadTab(tabNo: number) {
        const tab = this.headerViewTabState.getTab(tabNo);
        if (tab) {
            this.textareaValueState.update(tab.text);
            this.textareaSelectionStartState.update(getCursor(tab.text, tab.selectionStart));
            this.textareaSelectionEndState.update(getCursor(tab.text, tab.selectionEnd));
            this.textareaScrollPositionState.update(tab.scrollTop, tab.scrollLeft);
            this.headerViewTabState.updateName();
            this.reflectToTextarea();
        }
    }

    private handleHeaderViewTabDropdownClick(event: MouseEvent): void {
        if (!this.headerViewTabState.visible) {
            this.headerViewTabState.storeName(this.headerViewTabState.current, this.headerViewTabInput!.value);
            this.visibleHeaderViewTabSelect();
        } else {
            this.hiddenHeaderViewTabSelect();
        }
        event.stopPropagation();
    }

    private handleHeaderViewTabSelectChange(event: Event): void {
        const curTabNo = this.headerViewTabState.current;
        const newTabNo = this.headerViewTabSelect!.selectedIndex;
        if (curTabNo !== newTabNo) {
            // store current tab
            this.storeTab(curTabNo);
            // set current tab
            this.headerViewTabState.current = newTabNo;
            // load new tab
            this.loadTab(newTabNo);
        }
        this.headerViewTabState.updateVisible(false);
        this.requestTickAnimationFrame();
        event.stopPropagation();
    }

    private handleHeaderViewTabAddClick(event: MouseEvent): void {
        const curTabNo = this.headerViewTabState.current;
        // append new tab
        this.headerViewTabState.appendTab();
        // store current tab
        this.storeTab(curTabNo);
        // load new tab
        this.loadTab(this.headerViewTabState.current);
        // event
        event.stopPropagation();
    }

    private handleHeaderViewTabDelClick(event: MouseEvent): void {
        // remove current tab
        this.headerViewTabState.removeTab();
        // load new tab
        this.loadTab(this.headerViewTabState.current);
        // event
        event.stopPropagation();
    }

    private handleHeaderViewChange(event: Event): void {
        const row = parseInt((event.target as HTMLOptionElement).value);
        const top = this.linenoViewState.getViewportTopAtRow(row);
        if (!isNaN(top)) {
            window.requestAnimationFrame(() => {
                this.textarea!.scrollTop = top;
            });
        }
    }

    private reflectToHeaderView() {
        if (this.headerViewTabState.dirtyName) {
            this.headerViewTabInput!.value = this.headerViewTabState.name;
        }
        if (this.headerViewTabState.dirtyVisible) {
            if (this.headerViewTabState.visible) {
                this.headerViewTabSelect!.innerHTML = this.headerViewTabState.getDowndownContent();
                this.headerViewTabSelect!.style.visibility = 'visible';
            } else if (this.headerViewTabSelect!.style.visibility !== 'hidden') {
                this.headerViewTabSelect!.style.visibility = 'hidden';
            }
        }
        this.headerViewTabState.complete();
        if (this.headerViewState.dirty) {
            const selected = this.headerViewSelect!.selectedIndex;
            this.headerViewSelect!.innerHTML = this.headerViewState.value;
            this.headerViewSelect!.selectedIndex = selected;
            this.headerViewState.complete();
        }
    }

    // lineno view

    private reflectToLinenoView() {
        const viewStateDirty = this.linenoViewState.dirty;
        const selectionDirty = this.linenoViewState.dirty || this.textareaSelectionStartState.dirty || this.textareaSelectionEndState.dirty;
        // update content
        if (viewStateDirty) {
            this.linenoViewState.reflectContent(this.linenoViewCode!);
            this.linenoViewState.complete();
        }
        // update selection
        if (selectionDirty) {
            const cursor_start = this.textareaSelectionStartState;
            const cursor_end = this.textareaSelectionEndState;
            const row_start = cursor_start.row;
            const row_end = (cursor_start.row < cursor_end.row && cursor_end.column === 0) ? cursor_end.row - 1 : cursor_end.row;
            this.linenoViewCode!.querySelectorAll('span.'+EditorStyles.selected).forEach(e => e.classList.toggle(EditorStyles.selected, false));
            this.linenoViewCode!.querySelectorAll('span:nth-of-type(n+'+(row_start+1)+'):nth-of-type(-n+'+(row_end+1)+')').forEach(e => e.classList.toggle(EditorStyles.selected, true));
        }
        // update scroll size
        if (this.textareaScrollSizeState.dirty) {
            this.linenoViewPre!.style.height = this.textareaScrollSizeState.height + 'px';
        }
        // update client size
        if (this.textareaClientSizeState.dirty) {
            this.linenoView!.style.height = this.textareaClientSizeState.height + 'px';
        }
        // update scroll position
        if (this.textareaScrollPositionState.dirtyTop) {
            this.linenoView!.scrollTop = this.textareaScrollPositionState.top;
        }
    }

    // highlight view

    private reflectToHighlightView() {
        const highlightViewScrollSize = new SizeState(this.textareaScrollSizeState.width, 0, this.textareaScrollSizeState.dirty);
        const highlightViewScrollPosition = new ScrollPositionState(0, this.textareaScrollPositionState.left, false, this.textareaScrollPositionState.dirtyLeft);
        // update state
        if (this.highlightViewState.dirty || this.textareaClientSizeState.dirty || this.textareaScrollPositionState.dirtyTop) {
            const viewport_top = this.textareaScrollPositionState.top;
            const viewport_bottom = viewport_top + this.textareaClientSizeState.height;
            const viewport_top_row = this.linenoViewState.getStartRowAtViewportTop(viewport_top);
            const viewport_bottom_row = this.linenoViewState.getEndRowAtViewportBottom(viewport_bottom);
            // update state viewport_top, viewport_bottom
            this.highlightViewState.updateViewport(viewport_top, viewport_bottom);
            // update state row_start, row_end
            this.highlightViewState.updateViewportRow(viewport_top_row, viewport_bottom_row);
            // calculate scroll size height
            highlightViewScrollSize.updateHeight(this.linenoViewState.getViewportBottomAtRow(viewport_bottom_row, 0) - this.linenoViewState.getViewportTopAtRow(viewport_top_row, 0), true);
            // calculate scroll position top
            highlightViewScrollPosition.updateTop(viewport_top - this.linenoViewState.getViewportTopAtRow(viewport_top_row, 0), true);
        }
        // update content
        if (this.highlightViewState.dirty) {
            this.highlightViewState.reflectContent(this.highlightViewCode!);
            this.highlightViewState.complete();
        }
        // update scroll size
        if (highlightViewScrollSize.dirty) {
            this.highlightViewPre!.style.width = highlightViewScrollSize.width + 'px';
            this.highlightViewPre!.style.height = highlightViewScrollSize.height + 'px';
        }
        // update client size
        if (this.textareaClientSizeState.dirty) {
            this.highlightView!.style.width = this.textareaClientSizeState.width + 'px';
            this.highlightView!.style.height = this.textareaClientSizeState.height + 'px';
        }
        // update scroll position
        if (highlightViewScrollPosition.dirtyLeft) {
            this.highlightView!.scrollLeft = highlightViewScrollPosition.left;
        }
        if (highlightViewScrollPosition.dirtyTop) {
            this.highlightView!.scrollTop = highlightViewScrollPosition.top;
        }
    }

    // textarea

    private addTextareaEvents() {
        this.textarea!.addEventListener('keydown', this.textareaListenerKeydown);
        this.textarea!.addEventListener('input', this.textareaListenerInput);
        this.textarea!.addEventListener('scroll', this.textareaListenerScroll);
        this.textareaResizeObserver.observe(this.textarea!);
        this.textarea!.addEventListener('selectionchange', this.textareaListenerSelectionchange);
    }

    private removeTextareaEvents() {
        this.textarea!.removeEventListener('keydown', this.textareaListenerKeydown);
        this.textarea!.removeEventListener('input', this.textareaListenerInput);
        this.textarea!.removeEventListener('scroll', this.textareaListenerScroll);
        this.textareaResizeObserver.unobserve(this.textarea!);
        this.textareaResizeObserver.disconnect();
        this.textarea!.removeEventListener('selectionchange', this.textareaListenerSelectionchange);
    }

    private handleTextareaKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.repeat) {
            return;
        } else if (event.ctrlKey || event.metaKey) {
            if (event.key === '/') {
                this.toggleComment();
                event.preventDefault();
            }
        } else if (this.isVisibleSuggestionView()) {
            if (event.key === 'Tab') {
                this.hiddenSuggestionView();
                this.insertValue('    ');
                event.preventDefault();
            } else if (event.key === 'Escape' || event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                this.hiddenSuggestionView();
            } else if (event.key === 'ArrowDown') {
                this.focusSuggestionView();
                event.preventDefault();
            } else if (event.key === 'Enter') {
                const word = this.getSelectSuggestionWord(0);
                if (word) {
                    this.hiddenSuggestionView();
                    this.textarea!.focus();
                    this.applySuggestionWordToTextarea(word);
                    event.preventDefault();
                }
            }
        } else {
            if (event.key === 'Tab') {
                this.insertValue('    ');
                event.preventDefault();
            }
        }
    }

    private handleTextareaInput(_event: InputEvent): void {
        this.requestTickAnimationFrame();
        this.postWorkerInput();
    }

    private handleTextareaScroll(_event: Event): void {
        this.requestTickAnimationFrame();
    }

    private handleTextareaReSize(_entries: Array<ResizeObserverEntry>): void {
        this.requestTickAnimationFrame();
    }

    private handleTextareaSelectionchange(_event: Event): void {
        this.requestTickAnimationFrame();
    }

    private reflectToTextarea() {
        if (this.textareaValueState.dirty) {
            if (this.textarea) {
                this.textarea.value = this.textareaValueState.value;
                this.textarea.selectionStart = this.textareaSelectionStartState.position;
                this.textarea.selectionEnd = this.textareaSelectionEndState.position;
                this.postWorkerUpdate();
            }
        }
        if (this.textareaScrollPositionState.dirtyTop || this.textareaScrollPositionState.dirtyLeft) {
            if (this.textarea) {
                this.textarea.scrollTop = this.textareaScrollPositionState.top;
                this.textarea.scrollLeft = this.textareaScrollPositionState.left;
            }
        }
    }

    private storeTextareaValue() {
        this.textareaValueState.update(this.textarea!.value);
    }

    private reflectedTextareaValue() {
        this.textareaValueState.complete();
    }

    private storeTextareaSelection() {
        const start = this.textarea!.selectionStart;
        const end = this.textarea!.selectionEnd;
        const text = this.textarea!.value;
        const cursor_start = getCursor(text, start);
        const cursor_end = getCursor(text, end);
        this.textareaSelectionStartState.update(cursor_start);
        this.textareaSelectionEndState.update(cursor_end);
    }

    private reflectedTextareaSelection() {
        this.textareaSelectionStartState.complete();
        this.textareaSelectionEndState.complete();
    }

    private storeTextareaScrollSize() {
        const width = this.textarea!.scrollWidth;
        const height = this.textarea!.scrollHeight;
        this.textareaScrollSizeState.update(width, height);
    }

    private reflectedTextareaScrollSize() {
        this.textareaScrollSizeState.complete();
    }

    private storeTextareaClientSize() {
        const width = this.textarea!.clientWidth;
        const height = this.textarea!.clientHeight;
        this.textareaClientSizeState.update(width, height);
    }

    private reflectedTextareaClientSize() {
        this.textareaClientSizeState.complete();
    }

    private storeTextareaScrollPosition() {
        const top = this.textarea!.scrollTop;
        const left = this.textarea!.scrollLeft;
        this.textareaScrollPositionState.updateTop(top);
        this.textareaScrollPositionState.updateLeft(left);
    }

    private reflectedTextareaScrollPosition() {
        this.textareaScrollPositionState.completeTop();
        this.textareaScrollPositionState.completeLeft();
    }

    private toggleComment() {
        const selection_start = this.textarea!.selectionStart;
        const selection_end = this.textarea!.selectionEnd;
        const text = this.textarea!.value;
        const toggle_start = [text.substring(0, selection_start).lastIndexOf('\n')].reduce((a,v) => (v !== -1) ? v + 1 : a, 0);
        const toggle_end = [text.substring(0, selection_end).lastIndexOf('\n'), text.indexOf('\n', selection_end)].reduce((a,v) => (v !== -1 && toggle_start < v && (selection_end - 1) <= v && v < a) ? v : a, text.length);
        const toggle_text = text.substring(toggle_start, toggle_end);
        const toggle_lines = toggle_text.split('\n');
        const commentout = toggle_lines.reduce((a,v) => (a || !v.trimStart().startsWith('//')), false);
        const indent = toggle_lines.map(v => v.replace(/^(\s*)(.*)/, '$1').length).reduce((a,v,i) => (i === 0 || v < a) ? v : a, 0);
        let new_selection_start = selection_start;
        let new_selection_end = selection_end;
        if (commentout) {
            for (let i = 0, position = toggle_start; i < toggle_lines.length; i++) {
                const line = toggle_lines[i];
                toggle_lines[i] = ' '.repeat(indent) + '// ' + line.substring(indent);
                if (position < selection_start) {
                    new_selection_start += 3;
                }
                if (position < selection_end) {
                    new_selection_end += 3;
                }
                position += line.length + 1;
            }
        } else {
            for (let i = 0, position = toggle_start; i < toggle_lines.length; i++) {
                const line = toggle_lines[i];
                toggle_lines[i] = line.replace(/\/\/\s?/,m => {
                    if (position < selection_start) {
                        new_selection_start -= m.length;
                    }
                    if (position < selection_end) {
                        new_selection_end -= m.length;
                    }
                    return '';
                });
                position += line.length + 1;
            }
        }
        this.textarea!.value = text.substring(0, toggle_start) + toggle_lines.join('\n') + text.substring(toggle_end);
        this.textarea!.selectionStart = new_selection_start;
        this.textarea!.selectionEnd = new_selection_end;
        this.requestTickAnimationFrame();
        this.postWorkerUpdate();
    }

    private insertValue(value: string, start?: number, end?: number) {
        start ??= this.textarea!.selectionStart;
        end ??= this.textarea!.selectionEnd;
        const text = this.textarea!.value;
        this.textarea!.value = text.substring(0, start) + value + text.substring(end);
        this.textarea!.selectionStart = this.textarea!.selectionEnd = start + value.length;
        this.requestTickAnimationFrame();
        this.postWorkerUpdate();
    }

    private applySuggestionWordToTextarea(word: string) {
        const text = this.textarea!.value;
        let start = this.textarea!.selectionStart;
        let end = this.textarea!.selectionEnd;
        for (let i = start - 1;0 <= i && !isDelimiter(text.charAt(i)); start = i--);
        for (;end < text.length && !isDelimiter(text.charAt(end)); end++);
        const insert_word = word + ((text.charAt(end) !== ',') ? ',' : '');
        this.insertValue(insert_word, start, end);
    }

    // suggestion view

    private addSuggestionViewEvents() {
        this.suggestionViewSelect!.addEventListener('keydown', this.suggestionViewListenerKeydown);
    }

    private removeSuggestionViewEvents() {
        this.suggestionViewSelect!.removeEventListener('keydown', this.suggestionViewListenerKeydown);
    }

    private handleSuggestionViewKeyDown(event: KeyboardEvent): void {
        if (event.defaultPrevented || event.repeat) {
            return;
        } else if (event.key === 'Escape') {
            this.hiddenSuggestionView();
            this.textarea!.focus();
            event.preventDefault();
        } else if (event.key === 'Backspace') {
            this.hiddenSuggestionView();
            this.textarea!.focus();
            event.preventDefault();
            event.stopPropagation();
        } else if (event.key === 'Enter') {
            const word = this.getSelectSuggestionWord();
            if (word) {
                this.hiddenSuggestionView();
                this.textarea!.focus();
                this.applySuggestionWordToTextarea(word);
                event.preventDefault();
            }
        }
    }

    private reflectToSuggestionView() {
        const dirty = this.textareaValueState.dirty || this.suggestionViewState.dirty;
        if (dirty) {
            const caret = this.highlightViewCode!.querySelector('span.caret') as HTMLSpanElement;
            if (this.suggestionViewState.visible && caret) {
                this.suggestionViewSelect!.innerHTML = this.suggestionViewState.content;
                if (this.suggestionView!.style.visibility !== 'visible') {
                    this.suggestionViewSelect!.selectedIndex = -1;
                    this.suggestionViewSelect!.scrollTop = 0;
                }
                this.suggestionView!.style.top = (caret.offsetTop + caret.offsetHeight - this.highlightView!.scrollTop) + 'px';
                this.suggestionView!.style.left = (caret.offsetLeft - this.highlightView!.scrollLeft) + 'px';
                this.suggestionView!.style.visibility = 'visible';
            } else if (this.suggestionView!.style.visibility === 'visible') {
                this.suggestionView!.style.visibility = 'hidden';
            }
        }
        this.suggestionViewState.complete();
        // this.suggestionViewState.dirty = false;
    }

    private isVisibleSuggestionView(): boolean {
        return this.suggestionView!.style.visibility === 'visible';
    }

    private hiddenSuggestionView() {
        if (this.suggestionViewState.visible) {
            this.suggestionViewState.visible = false;
            this.requestTickAnimationFrame();
        }
    }

    private focusSuggestionView() {
        if (this.isVisibleSuggestionView()) {
            this.suggestionViewSelect!.selectedIndex = 0;
            this.suggestionViewSelect!.scrollTop = 0;
            this.suggestionViewSelect!.focus();
        }
    }

    private getSelectSuggestionWord(select?: number): string | null {
        select ??= this.suggestionViewSelect!.selectedIndex;
        if (0 <= select && select < this.suggestionViewSelect!.options.length) {
            return this.suggestionViewSelect!.options[select].value;
        }
        return null;
    }

    // document

    private addDocumentEvents() {
        document.addEventListener('click', this.documentListenerClick);
    }

    private removeDocumentEvents() {
        document.removeEventListener('click', this.documentListenerClick);
    }

    private handleDocumentClick(event: MouseEvent):void {
        if (this.headerViewTabSelect!.contains(event.target as Node)) {
        } else {
            this.hiddenHeaderViewTabSelect();
        }
        if (this.suggestionView!.contains(event.target as Node)) {
        } else {
            this.hiddenSuggestionView();
        }
    }

    // worker

    private handleWorkerMessage(event: MessageEvent<any>):any {
        // header view
        this.headerViewState.update(event.data.headerViewHtml);
        // lineno view
        this.linenoViewState.update(event.data.linenoViewHtml);
        // highlight view
        this.highlightViewState.updateContent(event.data.highlightViewHtml);
        // suggestion view
        this.suggestionViewState.updateContent(event.data.suggestionViewHtml);
        // update request
        if (this.headerViewState.dirty || this.linenoViewState.dirty || this.highlightViewState.dirty || this.suggestionViewState.dirty) {
            this.requestTickAnimationFrame();
        }
    }

    private postWorkerInput() {
        const start = this.textarea!.selectionStart;
        const end = this.textarea!.selectionEnd;
        const text = this.textarea!.value;
        this.worker!.port.postMessage({
            suggestion: true,
            selectionStart: start,
            selectionEnd: end,
            text: text
        });
    }

    private postWorkerUpdate() {
        const start = this.textarea!.selectionStart;
        const end = this.textarea!.selectionEnd;
        const text = this.textarea!.value;
        this.worker!.port.postMessage({
            suggestion: false,
            selectionStart: start,
            selectionEnd: end,
            text: text
        });
    }

    // animation frame

    private requestTickAnimationFrame(): void {
        if (this.tickAnimationFrameID !== 0) {
            window.cancelAnimationFrame(this.tickAnimationFrameID);
            this.tickAnimationFrameID = 0;
        }
        this.tickAnimationFrameID = window.requestAnimationFrame((t: DOMHighResTimeStamp) => this.handleTickAnimationFrame(t));
    }

    private handleTickAnimationFrame(_time: DOMHighResTimeStamp): void {
        this.tickAnimationFrameID = 0;
        // textarea
        this.storeTextareaValue();
        this.storeTextareaSelection();
        this.storeTextareaScrollSize();
        this.storeTextareaClientSize();
        this.storeTextareaScrollPosition();
        // header view
        this.reflectToHeaderView();
        // lineno view
        this.reflectToLinenoView();
        // highlight view
        this.reflectToHighlightView();
        // suggestion view
        this.reflectToSuggestionView();
        // end
        this.reflectedTextareaValue();
        this.reflectedTextareaSelection();
        this.reflectedTextareaScrollSize();
        this.reflectedTextareaClientSize();
        this.reflectedTextareaScrollPosition();
    }
}

customElements.define('yossq236-custom-editor-element', Editor);