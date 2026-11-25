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

class ContentState {
    _value: string;
    _dirty: boolean;

    constructor() {
        this._value = '';
        this._dirty = false;
    }

    update(newValue: string) {
        if (this._value !== newValue) {
            this._value = newValue;
            this._dirty = true;
        }
    }

    complete() {
        this._dirty = false;
    }

    get value(): string {
        return this._value;
    }
    get dirty(): boolean {
        return this._dirty;
    }
}

class SizeState {
    _width: number;
    _height: number;
    _dirty: boolean;

    constructor(width: number = 0, height: number = 0, dirty: boolean = false) {
        this._width = width;
        this._height = height;
        this._dirty = dirty;
    }

    update(newWidth: number, newHeight: number) {
        if (this._width !== newWidth || this._height !== newHeight) {
            this._width = newWidth;
            this._height = newHeight;
            this._dirty = true;
        }
    }

    updateWidth(newWidth: number, dirty: boolean = false) {
        if (this._width !== newWidth || dirty) {
            this._width = newWidth;
            this._dirty = true;
        }
    }

    updateHeight(newHeight: number, dirty: boolean = false) {
        if (this._height !== newHeight || dirty) {
            this._height = newHeight;
            this._dirty = true;
        }
    }

    complete() {
        this._dirty = false;
    }

    get width(): number {
        return this._width;
    }
    get height(): number {
        return this._height;
    }
    get dirty(): boolean {
        return this._dirty;
    }
}

class ScrollState {
    _top: number;
    _left: number;
    _dirtyTop: boolean;
    _dirtyLeft: boolean;

    constructor(top: number = 0, left: number = 0, dirtyTop: boolean = false, dirtyLeft: boolean = false) {
        this._top = top;
        this._left = left;
        this._dirtyTop = dirtyTop;
        this._dirtyLeft = dirtyLeft;
    }

    update(newTop: number, newLeft: number, dirty: boolean = false) {
        this.updateTop(newTop, dirty);
        this.updateLeft(newLeft, dirty);
    }
    updateTop(newTop: number, dirty: boolean = false) {
        if (this._top !== newTop || dirty) {
            this._top = newTop;
            this._dirtyTop = true;
        }
    }
    updateLeft(newLeft: number, dirty: boolean = false) {
        if (this._left !== newLeft || dirty) {
            this._left = newLeft;
            this._dirtyLeft = true;
        }
    }

    complete() {
        this.completeTop();
        this.completeLeft();
    }
    completeTop() {
        this._dirtyTop = false;
    }
    completeLeft() {
        this._dirtyLeft = false;
    }

    get top(): number {
        return this._top;
    }
    get left(): number {
        return this._left;
    }
    get dirtyTop(): boolean {
        return this._dirtyTop;
    }
    get dirtyLeft(): boolean {
        return this._dirtyLeft;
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
    _dirty: boolean;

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
        this._dirty = true;
    }

    update(tabs: Array<TabData>, current: number) {
        this._tabs = tabs;
        this._current = current;
        this._dirty = true;
    }

    getTab(index: number): TabData | undefined {
        if (0 <= index && index < this._tabs.length) {
            return this._tabs[index];
        }
        return undefined;
    }
    storeTab(index: number, name: string, text: string, selectionStart: number, selectionEnd: number, scrollTop: number, scrollLeft: number) {
        if (0 <= index && index < this._tabs.length) {
            var tab = this._tabs[index];
            tab.name = name;
            tab.text = text;
            tab.selectionStart = selectionStart;
            tab.selectionEnd = selectionEnd;
            tab.scrollTop = scrollTop;
            tab.scrollLeft = scrollLeft;
            this._dirty = true;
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
        this._dirty = true;
    }
    removeTab() {
        if (1 < this._tabs.length && 0 <= this._current && this._current < this._tabs.length) {
            this._tabs.splice(this._current, 1);
            this._current = Math.min(this._current, this._tabs.length - 1);
            this._dirty = true;
        }
    }

    complete() {
        this._dirty = false;
    }

    get current(): number {
        return this._current;
    }
    set current(newValue: number) {
        if (this._current !== newValue) {
            this._current = newValue;
            this._dirty = true;
        }
    }
    get name(): string {
        if (0 <= this._current && this._current < this._tabs.length) {
            return this._tabs[this._current].name;
        }
        return '';
    }
    set name(newValue: string) {
        if (0 <= this._current && this._current < this._tabs.length) {
            this._tabs[this._current].name = newValue;
            this._dirty = true;
        }
    }
    get content(): string {
        return this._tabs.map((tab, index) => `<option value="${index}">${tab.name}</option>`).join('');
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
    get tabs(): Array<TabData> {
        return this._tabs;
    }
}

interface HeaderViewState {
    content: string;
    dirty: boolean;
}

interface RowPosition {
    top: number;
    bottom: number;
}

interface LinenoViewState {
    content: string;
    rows: Array<RowPosition>;
    dirty: boolean;
}

interface HighlightViewState {
    content: string;
    rows: Array<string>;
    viewport_top: number;
    viewport_bottom: number;
    row_start: number;
    row_end: number;
    dirty: boolean;
}

interface SuggestionViewState {
    content: string;
    visible: boolean;
    dirty: boolean;
}

export class Editor extends HTMLElement {
    // containor
    private container: HTMLElement | undefined;
    // header view
    private headerView: HTMLElement | undefined;
    private headerViewDiv1: HTMLElement | undefined;
    private headerViewTabInput: HTMLInputElement | undefined;
    private headerViewTabDropdown: HTMLButtonElement | undefined;
    private headerViewTabDropdownListenerClick: (event: MouseEvent) => void;
    private headerViewTabSelect: HTMLSelectElement | undefined;
    private headerViewTabSelectListenerChange: (event: Event) => void;
    private headerViewDiv2: HTMLElement | undefined;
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
    private bodyContainer: HTMLElement | undefined;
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
    private textareaContentState: ContentState;
    private textareaSelectionStartState: SelectionState;
    private textareaSelectionEndState: SelectionState;
    private textareaScrollSizeState: SizeState;
    private textareaClientSizeState: SizeState;
    private textareaScrollPositionState: ScrollState;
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
        this.headerViewState = {content: '', dirty: false};
        // initialize lineno view
        this.linenoViewState = {content: '', rows: new Array<RowPosition>, dirty: false};
        // initialize body container
        // initialize highlight view
        this.highlightViewState = {content: '', rows: new Array<string>, viewport_top: 0, viewport_bottom: 0,row_start: 0, row_end: 0, dirty: false};
        // initialize textarea
        this.textareaListenerKeydown = e => this.handleTextareaKeyDown(e);
        this.textareaListenerInput = e => this.handleTextareaInput(e);
        this.textareaListenerScroll = e => this.handleTextareaScroll(e);
        this.textareaResizeObserver = new ResizeObserver(e => this.handleTextareaReSize(e));
        this.textareaListenerSelectionchange = e => this.handleTextareaSelectionchange(e);
        this.textareaContentState = new ContentState();
        this.textareaSelectionStartState = new SelectionState();
        this.textareaSelectionEndState = new SelectionState();
        this.textareaScrollSizeState = new SizeState();
        this.textareaClientSizeState = new SizeState();
        this.textareaScrollPositionState = new ScrollState();
        // initialize suggestion view
        this.suggestionViewListenerKeydown = e => this.handleSuggestionViewKeyDown(e);
        this.suggestionViewState = {content: '', visible: false, dirty: false};
        // common
        this.documentListenerClick = e => this.handleDocumentClick(e);
        // initialize animation frame
        this.tickAnimationFrameID = 0;
        // initialize connected
        this.connected = false;
    }

    // Web Components - lifecycle callbacks

    public connectedCallback() {
        // Implemented using Light DOM.
        // create container
        this.container = el('div', EditorStyles.container, undefined, [
            // create header view
            (this.headerView = el('div', EditorStyles.headerView, undefined, [
                (this.headerViewDiv1 = el('div', undefined, undefined, [
                    (this.headerViewTabInput = el('input', undefined, {'type': 'text'})),
                    (this.headerViewTabDropdown = el('button', undefined, undefined, ['▼'])),
                    (this.headerViewTabSelect = el('select', undefined, {'size': '5'})),
                ])),
                (this.headerViewDiv2 = el('div', undefined, undefined, [
                    (this.headerViewTabAdd = el('button', undefined, undefined, ['＋'])),
                    (this.headerViewTabDel = el('button', undefined, undefined, ['－'])),
                ])),
                (this.headerViewSelect = el('select')),
            ])),
            // create lineno view
            (this.linenoView = el('div', EditorStyles.linenoView, undefined, [
                (this.linenoViewPre = el('pre', undefined, undefined, [
                    (this.linenoViewCode = el('code')),
                ])),
            ])),
            // create body container
            (this.bodyContainer = el('div', EditorStyles.bodyContainer, undefined, [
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
            ])),
        ]);
        // mount container
        this.appendChild(this.container);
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
        // reflect textarea
        this.reflectToTextarea();
        // this.reflectScrollPositionToTextarea();
    }

    public disconnectedCallback() {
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
        // remove suggestion view
        this.suggestionViewSelect!.parentElement?.removeChild(this.suggestionViewSelect!);
        this.suggestionView!.parentElement?.removeChild(this.suggestionView!);
        // remove textarea
        this.textarea!.parentElement?.removeChild(this.textarea!);
        // remove highlight view
        this.highlightViewCode!.parentElement?.removeChild(this.highlightViewCode!);
        this.highlightViewPre!.parentElement?.removeChild(this.highlightViewPre!);
        this.highlightView!.parentElement?.removeChild(this.highlightView!);
        // remove body container
        this.bodyContainer!.parentElement?.removeChild(this.bodyContainer!);
        // remove lineno view
        this.linenoViewCode!.parentElement?.removeChild(this.linenoViewCode!);
        this.linenoViewPre!.parentElement?.removeChild(this.linenoViewPre!);
        this.linenoView!.parentElement?.removeChild(this.linenoView!);
        // remove header view
        this.headerViewTabInput!.parentElement?.removeChild(this.headerViewTabInput!);
        this.headerViewTabDropdown!.parentElement?.removeChild(this.headerViewTabDropdown!);
        this.headerViewTabSelect!.parentElement?.removeChild(this.headerViewTabSelect!);
        this.headerViewTabAdd!.parentElement?.removeChild(this.headerViewTabAdd!);
        this.headerViewTabDel!.parentElement?.removeChild(this.headerViewTabDel!);
        this.headerViewSelect!.parentElement?.removeChild(this.headerViewSelect!);
        this.headerViewDiv1!.parentElement?.removeChild(this.headerViewDiv1!);
        this.headerViewDiv2!.parentElement?.removeChild(this.headerViewDiv2!);
        this.headerView!.parentElement?.removeChild(this.headerView!);
        // remove container
        this.container!.parentElement?.removeChild(this.container!);
    }

    // property

    get state(): string {
        var text = (this.textarea) ? this.textarea.value : this.textareaContentState.value;
        var selectionStart = (this.textarea) ? this.textarea.selectionStart : this.textareaSelectionStartState.position;
        var selectionEnd = (this.textarea) ? this.textarea.selectionEnd : this.textareaSelectionEndState.position;
        var scrollTop = this.textareaScrollPositionState.top;
        var scrollLeft = this.textareaScrollPositionState.left;
        var current = this.headerViewTabState.current;
        this.headerViewTabState.storeTab(current, this.headerViewTabState.name, text, selectionStart, selectionEnd, scrollTop, scrollLeft);
        return JSON.stringify({
            text: text,
            selectionStart: selectionStart,
            selectionEnd: selectionEnd,
            scrollTop: scrollTop,
            scrollLeft: scrollLeft,
            tabs: this.headerViewTabState.tabs,
            current: current,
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
        // store
        this.textareaContentState.update(state_obj.text);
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

    private isVisibleHeaderViewTabSelect(): boolean {
        return this.headerViewTabSelect!.style.visibility === 'visible';
    }

    private visibleHeaderViewTabSelect() {
        if (!this.headerViewTabState.visible) {
            this.headerViewTabState.visible = true;
            this.requestTickAnimationFrame();
        }
    }

    private hiddenHeaderViewTabSelect() {
        if (this.headerViewTabState.visible) {
            this.headerViewTabState.visible = false;
            this.requestTickAnimationFrame();
        }
    }

    private focusHeaderViewTabSelect() {
        if (this.isVisibleHeaderViewTabSelect()) {
            this.headerViewTabSelect!.selectedIndex = 0;
            this.headerViewTabSelect!.scrollTop = 0;
            this.headerViewTabSelect!.focus();
        }
    }

    private handleHeaderViewTabDropdownClick(event: MouseEvent): void {
        if (!this.headerViewTabState.visible) {
            this.headerViewTabState.name = this.headerViewTabInput!.value;
            this.visibleHeaderViewTabSelect();
        } else {
            this.hiddenHeaderViewTabSelect();
        }
        event.stopPropagation();
    }

    private handleHeaderViewTabSelectChange(event: Event): void {
        const nCur = this.headerViewTabState.current;
        const nNew = this.headerViewTabSelect!.selectedIndex;
        if (nCur !== nNew) {
            // store current
            this.headerViewTabState.storeTab(
                nCur,
                this.headerViewTabInput!.value,
                this.textarea!.value,
                this.textarea!.selectionStart,
                this.textarea!.selectionEnd,
                this.textareaScrollPositionState.top,
                this.textareaScrollPositionState.left);
            // load new
            var newTab = this.headerViewTabState.getTab(nNew);
            if (newTab) {
                this.textareaContentState.update(newTab.text);
                this.textareaSelectionStartState.update(getCursor(newTab.text, newTab.selectionStart));
                this.textareaSelectionEndState.update(getCursor(newTab.text, newTab.selectionEnd));
                this.textareaScrollPositionState.update(newTab.scrollTop, newTab.scrollLeft);
                this.reflectToTextarea();
            }
            this.headerViewTabState.current = nNew;
        }
        this.headerViewTabState.visible = false;
        this.requestTickAnimationFrame();
        event.stopPropagation();
    }

    private handleHeaderViewTabAddClick(event: MouseEvent): void {
        this.headerViewTabState.appendTab();
        this.requestTickAnimationFrame();
        event.stopPropagation();
    }

    private handleHeaderViewTabDelClick(event: MouseEvent): void {
        this.headerViewTabState.removeTab();
        this.requestTickAnimationFrame();
        event.stopPropagation();
    }

    private handleHeaderViewChange(event: Event): void {
        const row = parseInt((event.target as HTMLOptionElement).value);
        if (0 <= row && row < this.linenoViewState.rows.length) {
            const top = this.linenoViewState.rows[row].top;
            window.requestAnimationFrame(() => {
                this.textarea!.scrollTop = top;
            });
        }
    }

    private reflectToHeaderView() {
        if (this.headerViewTabState.dirty) {
            this.headerViewTabInput!.value = this.headerViewTabState.name;
            if (this.headerViewTabState.visible) {
                this.headerViewTabSelect!.innerHTML = this.headerViewTabState.content;
                this.headerViewTabSelect!.style.visibility = 'visible';
            } else if (this.headerViewTabSelect!.style.visibility !== 'hidden') {
                this.headerViewTabSelect!.style.visibility = 'hidden';
            }
            this.headerViewTabState.complete();
        }
        if (this.headerViewState.dirty) {
            const selected = this.headerViewSelect!.selectedIndex;
            this.headerViewSelect!.innerHTML = this.headerViewState.content;
            this.headerViewSelect!.selectedIndex = selected;
            this.headerViewState.dirty = false;
        }
    }

    // lineno view

    private reflectToLinenoView() {
        const viewStateDirty = this.linenoViewState.dirty;
        const selectionDirty = this.linenoViewState.dirty || this.textareaSelectionStartState.dirty || this.textareaSelectionEndState.dirty;
        // update content
        if (viewStateDirty) {
            this.linenoViewCode!.innerHTML = this.linenoViewState.content;
            const spans = this.linenoViewCode!.querySelectorAll('span');
            const spansLen = spans.length;
            const result = new Array<RowPosition>;
            for (let i = 0; i < spansLen; i++) {
                const e = spans[i];
                result.push({top: e.offsetTop, bottom: e.offsetTop + e.offsetHeight});
            }
            this.linenoViewState.rows = result;
            this.linenoViewState.dirty = false;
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
        const scrollSizeState = new SizeState(this.textareaScrollSizeState.width, 0, this.textareaScrollSizeState.dirty);
        // const scrollSizeState: SizeState = {width: this.textareaScrollSize.width, height: 0, dirty: this.textareaScrollSize.dirty};
        const scrollPositionState = new ScrollState(0, this.textareaScrollPositionState.left, false, this.textareaScrollPositionState.dirtyLeft);
        // const scrollPositionState: ScrollState = {top: 0, left: this.textareaScrollPosition.left, dirty_top: false, dirty_left: this.textareaScrollPosition.dirty_left};
        if (this.highlightViewState.dirty || this.textareaClientSizeState.dirty || this.textareaScrollPositionState.dirtyTop) {
            const viewport_top = this.textareaScrollPositionState.top;
            const viewport_bottom = viewport_top + this.textareaClientSizeState.height;
            const row_start = Math.max(0, this.linenoViewState.rows.findIndex(v => viewport_top < v.bottom));
            const row_end = Math.max(0, this.linenoViewState.rows.findLastIndex(v => v.top < viewport_bottom));
            // update state row_start, row_end
            if (this.highlightViewState.row_start !== row_start || this.highlightViewState.row_end !== row_end) {
                this.highlightViewState.row_start = row_start;
                this.highlightViewState.row_end = row_end;
                this.highlightViewState.dirty = true;
            }
            // update state viewport_top, viewport_bottom
            if (this.highlightViewState.viewport_top !== viewport_top || this.highlightViewState.viewport_bottom !== viewport_bottom) {
                this.highlightViewState.viewport_top = viewport_top;
                this.highlightViewState.viewport_bottom = viewport_bottom;
            }
            // update state scroll size height
            scrollSizeState.updateHeight(((row_end < this.linenoViewState.rows.length) ? this.linenoViewState.rows[row_end].bottom : 0) - ((row_start < this.linenoViewState.rows.length) ? this.linenoViewState.rows[row_start].top : 0), true);
            // scrollSizeState.height = ((row_end < this.linenoViewState.rows.length) ? this.linenoViewState.rows[row_end].bottom : 0) - ((row_start < this.linenoViewState.rows.length) ? this.linenoViewState.rows[row_start].top : 0);
            // scrollSizeState.dirty = true;
            // update state scroll position top
            scrollPositionState.updateTop(viewport_top - ((row_start < this.linenoViewState.rows.length) ? this.linenoViewState.rows[row_start].top : 0), true);
            // scrollPositionState.top = viewport_top - ((row_start < this.linenoViewState.rows.length) ? this.linenoViewState.rows[row_start].top : 0);
            // scrollPositionState.dirty_top = true;
            // update content
            if (this.highlightViewState.dirty) {
                this.highlightViewCode!.innerHTML = this.highlightViewState.rows.slice(row_start, row_end + 1).join('\n');
                this.highlightViewState.dirty = false;
            }
        }
        // update scroll size
        if (scrollSizeState.dirty) {
            this.highlightViewPre!.style.width = scrollSizeState.width + 'px';
            this.highlightViewPre!.style.height = scrollSizeState.height + 'px';
        }
        // update client size
        if (this.textareaClientSizeState.dirty) {
            this.highlightView!.style.width = this.textareaClientSizeState.width + 'px';
            this.highlightView!.style.height = this.textareaClientSizeState.height + 'px';
        }
        // update scroll position
        if (scrollPositionState.dirtyLeft) {
            this.highlightView!.scrollLeft = scrollPositionState.left;
        }
        if (scrollPositionState.dirtyTop) {
            this.highlightView!.scrollTop = scrollPositionState.top;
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
        if (this.textareaContentState.dirty) {
            if (this.textarea) {
                this.textarea.value = this.textareaContentState.value;
                this.textarea.selectionStart = this.textareaSelectionStartState.position;
                this.textarea.selectionEnd = this.textareaSelectionEndState.position;
                this.textareaContentState.complete();
                // this.textareaContent.dirty = false;
                this.postWorkerUpdate();
            }
        }
        if (this.textareaScrollPositionState.dirtyTop || this.textareaScrollPositionState.dirtyLeft) {
            if (this.textarea) {
                this.textarea!.scrollTop = this.textareaScrollPositionState.top;
                this.textarea!.scrollLeft = this.textareaScrollPositionState.left;
            }
        }
    }

    // private reflectScrollPositionToTextarea() {
    //     if (this.textareaScrollPositionState.dirtyTop || this.textareaScrollPositionState.dirtyLeft) {
    //         if (this.textarea) {
    //             // window.requestAnimationFrame(() => {
    //                 this.textarea!.scrollTop = this.textareaScrollPositionState.top;
    //                 this.textarea!.scrollLeft = this.textareaScrollPositionState.left;
    //             // });
    //         }
    //     }
    // }

    private storeSelection() {
        const start = this.textarea!.selectionStart;
        const end = this.textarea!.selectionEnd;
        const text = this.textarea!.value;
        const cursor_start = getCursor(text, start);
        const cursor_end = getCursor(text, end);
        this.textareaSelectionStartState.update(cursor_start);
        // if (this.textareaSelectionStart.position !== cursor_start.position) {
        //     this.textareaSelectionStart.position = cursor_start.position;
        //     this.textareaSelectionStart.column = cursor_start.column;
        //     this.textareaSelectionStart.row = cursor_start.row;
        //     this.textareaSelectionStart.dirty = true;
        // }
        this.textareaSelectionEndState.update(cursor_end);
        // if (this.textareaSelectionEnd.position !== cursor_end.position) {
        //     this.textareaSelectionEnd.position = cursor_end.position;
        //     this.textareaSelectionEnd.column = cursor_end.column;
        //     this.textareaSelectionEnd.row = cursor_end.row;
        //     this.textareaSelectionEnd.dirty = true;
        // }
    }

    private reflectedSelection() {
        this.textareaSelectionStartState.complete();
        // this.textareaSelectionStart.dirty = false;
        this.textareaSelectionEndState.complete();
        // this.textareaSelectionEnd.dirty = false;
    }

    private storeScrollSize() {
        const width = this.textarea!.scrollWidth;
        const height = this.textarea!.scrollHeight;
        this.textareaScrollSizeState.update(width, height);
        // if (this.textareaScrollSize.width !== width || this.textareaScrollSize.height !== height) {
        //     this.textareaScrollSize.width = width;
        //     this.textareaScrollSize.height = height;
        //     this.textareaScrollSize.dirty = true;
        // }
    }

    private reflectedScrollSize() {
        this.textareaScrollSizeState.complete();
        // this.textareaScrollSize.dirty = false;
    }

    private storeClientSize() {
        const width = this.textarea!.clientWidth;
        const height = this.textarea!.clientHeight;
        this.textareaClientSizeState.update(width, height);
        // if (this.textareaClientSize.width !== width || this.textareaClientSize.height !== height) {
        //     this.textareaClientSize.width = width;
        //     this.textareaClientSize.height = height;
        //     this.textareaClientSize.dirty = true;
        // }
    }

    private reflectedClientSize() {
        this.textareaClientSizeState.complete();
        // this.textareaClientSize.dirty = false;
    }

    private storeScrollPosition() {
        const top = this.textarea!.scrollTop;
        const left = this.textarea!.scrollLeft;
        this.textareaScrollPositionState.updateTop(top);
        // if (this.textareaScrollPosition.top !== top) {
        //     this.textareaScrollPosition.top = top;
        //     this.textareaScrollPosition.dirty_top = true;
        // }
        this.textareaScrollPositionState.updateLeft(left);
        // if (this.textareaScrollPosition.left !== left) {
        //     this.textareaScrollPosition.left = left;
        //     this.textareaScrollPosition.dirty_left = true;
        // }
    }

    private reflectedScrollPosition() {
        this.textareaScrollPositionState.completeTop();
        // this.textareaScrollPosition.dirty_top = false;
        this.textareaScrollPositionState.completeLeft();
        // this.textareaScrollPosition.dirty_left = false;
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
        const dirty = this.textareaContentState.dirty || this.suggestionViewState.dirty;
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
        this.suggestionViewState.dirty = false;
    }

    private isVisibleSuggestionView(): boolean {
        return this.suggestionView!.style.visibility === 'visible';
    }

    private hiddenSuggestionView() {
        if (this.suggestionViewState.visible) {
            this.suggestionViewState.visible = false;
            this.suggestionViewState.dirty = true;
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
        if (this.headerViewState.content !== event.data.headerViewHtml) {
            this.headerViewState.content = event.data.headerViewHtml;
            this.headerViewState.dirty = true;
            this.requestTickAnimationFrame();
        }
        // lineno view
        if (this.linenoViewState.content !== event.data.linenoViewHtml) {
            this.linenoViewState.content = event.data.linenoViewHtml;
            this.linenoViewState.dirty = true;
            this.requestTickAnimationFrame();
        }
        // highlight view
        if (this.highlightViewState.content !== event.data.highlightViewHtml) {
            this.highlightViewState.content = event.data.highlightViewHtml;
            this.highlightViewState.rows = event.data.highlightViewHtml.split('\n');
            this.highlightViewState.dirty = true;
            this.requestTickAnimationFrame();
        }
        // suggestion view
        if (this.suggestionViewState.content !== event.data.suggestionViewHtml) {
            this.suggestionViewState.content = event.data.suggestionViewHtml;
            this.suggestionViewState.visible = (event.data.suggestionViewHtml as string).length !== 0;
            this.suggestionViewState.dirty = true;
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
        this.storeSelection();
        this.storeScrollSize();
        this.storeClientSize();
        this.storeScrollPosition();
        // header view
        this.reflectToHeaderView();
        // lineno view
        this.reflectToLinenoView();
        // highlight view
        this.reflectToHighlightView();
        // suggestion view
        this.reflectToSuggestionView();
        // end
        this.reflectedSelection();
        this.reflectedScrollSize();
        this.reflectedClientSize();
        this.reflectedScrollPosition();
    }
}

customElements.define('yossq236-custom-editor-element', Editor);