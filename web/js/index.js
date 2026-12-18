import { app as e } from "/scripts/app.js";
// src/editorWorker.ts?sharedworker&url
var t = "/extensions/tag_prompt/assets/editorWorker.js", n = {
	container: "_container_1dmdg_13",
	linenoView: "_lineno-view_1dmdg_85",
	selected: "_selected_1dmdg_87",
	headerView: "_header-view_1dmdg_101",
	bodyContainer: "_body-container_1dmdg_263",
	highlightView: "_highlight-view_1dmdg_347",
	suggestionView: "_suggestion-view_1dmdg_413"
};
// src/utils.ts
function r(e) {
	return e === " " || e === "," || e === "\n" || 256 <= e.charCodeAt(0);
}
function i(e, t, n, r) {
	let i = document.createElement(e);
	return t && (i.className = t), n && Object.entries(n).forEach(([e, t]) => {
		i.setAttribute(e, t);
	}), r && r.forEach((e) => {
		typeof e == "string" ? i.appendChild(document.createTextNode(e)) : i.appendChild(e);
	}), i;
}
function a(e, t) {
	let n = e.substring(0, t);
	return {
		position: t,
		row: (n.match(/\n/g) || []).length,
		column: t - n.lastIndexOf("\n") - 1
	};
}
// src/editor.ts
function o(e) {
	return typeof e == "object" && !!e && "text" in e && "selectionStart" in e && "selectionEnd" in e && "scrollTop" in e && "scrollLeft" in e;
}
function s(e) {
	return typeof e == "object" && !!e && "text" in e && "selectionStart" in e && "selectionEnd" in e && "scrollTop" in e && "scrollLeft" in e && "tabs" in e;
}
var c = class {
	_value;
	_dirty;
	constructor() {
		this._value = "", this._dirty = !1;
	}
	update(e, t = !0) {
		this._value !== e && (this._value = e, this._dirty = t);
	}
	complete() {
		this._dirty = !1;
	}
	get value() {
		return this._value;
	}
	get dirty() {
		return this._dirty;
	}
}, l = class {
	_width;
	_height;
	_dirty;
	constructor(e = 0, t = 0, n = !1) {
		this._width = e, this._height = t, this._dirty = n;
	}
	update(e, t) {
		(this._width !== e || this._height !== t) && (this._width = e, this._height = t, this._dirty = !0);
	}
	updateWidth(e, t = !1) {
		(this._width !== e || t) && (this._width = e, this._dirty = !0);
	}
	updateHeight(e, t = !1) {
		(this._height !== e || t) && (this._height = e, this._dirty = !0);
	}
	complete() {
		this._dirty = !1;
	}
	get width() {
		return this._width;
	}
	get height() {
		return this._height;
	}
	get dirty() {
		return this._dirty;
	}
}, u = class {
	_top;
	_left;
	_dirtyTop;
	_dirtyLeft;
	constructor(e = 0, t = 0, n = !1, r = !1) {
		this._top = e, this._left = t, this._dirtyTop = n, this._dirtyLeft = r;
	}
	update(e, t, n = !1) {
		this.updateTop(e, n), this.updateLeft(t, n);
	}
	updateTop(e, t = !1) {
		(this._top !== e || t) && (this._top = e, this._dirtyTop = !0);
	}
	updateLeft(e, t = !1) {
		(this._left !== e || t) && (this._left = e, this._dirtyLeft = !0);
	}
	reset() {
		this._dirtyTop = !0, this._dirtyLeft = !0;
	}
	complete() {
		this.completeTop(), this.completeLeft();
	}
	completeTop() {
		this._dirtyTop = !1;
	}
	completeLeft() {
		this._dirtyLeft = !1;
	}
	get top() {
		return this._top;
	}
	get left() {
		return this._left;
	}
	get dirtyTop() {
		return this._dirtyTop;
	}
	get dirtyLeft() {
		return this._dirtyLeft;
	}
}, d = class {
	_position;
	_column;
	_row;
	_dirty;
	constructor() {
		this._position = 0, this._column = 0, this._row = 0, this._dirty = !1;
	}
	update(e) {
		this._dirty = this._position !== e.position, this._position = e.position, this._column = e.column, this._row = e.row;
	}
	complete() {
		this._dirty = !1;
	}
	get position() {
		return this._position;
	}
	get column() {
		return this._column;
	}
	get row() {
		return this._row;
	}
	get dirty() {
		return this._dirty;
	}
}, f = class {
	_tabs;
	_current;
	_visible;
	_dirty;
	constructor() {
		this._tabs = Array({
			name: "--- default ---",
			text: "",
			selectionStart: 0,
			selectionEnd: 0,
			scrollTop: 0,
			scrollLeft: 0
		}), this._current = 0, this._visible = !1, this._dirty = !0;
	}
	update(e, t) {
		this._tabs = e, this._current = t, this._dirty = !0;
	}
	getTab(e) {
		if (0 <= e && e < this._tabs.length) return this._tabs[e];
	}
	storeTab(e, t, n, r, i, a, o) {
		if (0 <= e && e < this._tabs.length) {
			var s = this._tabs[e];
			s.name = t, s.text = n, s.selectionStart = r, s.selectionEnd = i, s.scrollTop = a, s.scrollLeft = o, this._dirty = !0;
		}
	}
	appendTab() {
		this._tabs.push({
			name: "--- new ---",
			text: "",
			selectionStart: 0,
			selectionEnd: 0,
			scrollTop: 0,
			scrollLeft: 0
		}), this._dirty = !0;
	}
	removeTab() {
		1 < this._tabs.length && 0 <= this._current && this._current < this._tabs.length && (this._tabs.splice(this._current, 1), this._current = Math.min(this._current, this._tabs.length - 1), this._dirty = !0);
	}
	complete() {
		this._dirty = !1;
	}
	get current() {
		return this._current;
	}
	set current(e) {
		this._current !== e && (this._current = e, this._dirty = !0);
	}
	get name() {
		return 0 <= this._current && this._current < this._tabs.length ? this._tabs[this._current].name : "";
	}
	set name(e) {
		0 <= this._current && this._current < this._tabs.length && (this._tabs[this._current].name = e, this._dirty = !0);
	}
	get content() {
		return this._tabs.map((e, t) => `<option value="${t}">${e.name}</option>`).join("");
	}
	get visible() {
		return this._visible;
	}
	set visible(e) {
		this._visible !== e && (this._visible = e, this._dirty = !0);
	}
	get dirty() {
		return this._dirty;
	}
	get tabs() {
		return this._tabs;
	}
}, p = class {
	_content;
	_dirty;
	constructor() {
		this._content = "", this._dirty = !1;
	}
	update(e) {
		this._content !== e && (this._content = e, this._dirty = !0);
	}
	complete() {
		this._dirty = !1;
	}
	get content() {
		return this._content;
	}
	get dirty() {
		return this._dirty;
	}
}, m = class extends HTMLElement {
	container;
	headerViewTabInput;
	headerViewTabDropdown;
	headerViewTabDropdownListenerClick;
	headerViewTabSelect;
	headerViewTabSelectListenerChange;
	headerViewTabAdd;
	headerViewTabAddListenerClick;
	headerViewTabDel;
	headerViewTabDelListenerClick;
	headerViewSelect;
	headerViewListenerChange;
	headerViewTabState;
	headerViewState;
	linenoView;
	linenoViewPre;
	linenoViewCode;
	linenoViewState;
	highlightView;
	highlightViewPre;
	highlightViewCode;
	highlightViewState;
	textarea;
	textareaListenerKeydown;
	textareaListenerInput;
	textareaListenerScroll;
	textareaResizeObserver;
	textareaListenerSelectionchange;
	textareaContentState;
	textareaSelectionStartState;
	textareaSelectionEndState;
	textareaScrollSizeState;
	textareaClientSizeState;
	textareaScrollPositionState;
	suggestionView;
	suggestionViewSelect;
	suggestionViewListenerKeydown;
	suggestionViewState;
	documentListenerClick;
	worker;
	tickAnimationFrameID;
	createdElements = !1;
	connected = !1;
	constructor() {
		super(), this.headerViewTabDropdownListenerClick = (e) => this.handleHeaderViewTabDropdownClick(e), this.headerViewTabSelectListenerChange = (e) => this.handleHeaderViewTabSelectChange(e), this.headerViewTabAddListenerClick = (e) => this.handleHeaderViewTabAddClick(e), this.headerViewTabDelListenerClick = (e) => this.handleHeaderViewTabDelClick(e), this.headerViewTabState = new f(), this.headerViewListenerChange = (e) => this.handleHeaderViewChange(e), this.headerViewState = new p(), this.linenoViewState = {
			content: "",
			rows: [],
			dirty: !1
		}, this.highlightViewState = {
			content: "",
			rows: [],
			viewport_top: 0,
			viewport_bottom: 0,
			row_start: 0,
			row_end: 0,
			dirty: !1
		}, this.textareaListenerKeydown = (e) => this.handleTextareaKeyDown(e), this.textareaListenerInput = (e) => this.handleTextareaInput(e), this.textareaListenerScroll = (e) => this.handleTextareaScroll(e), this.textareaResizeObserver = new ResizeObserver((e) => this.handleTextareaReSize(e)), this.textareaListenerSelectionchange = (e) => this.handleTextareaSelectionchange(e), this.textareaContentState = new c(), this.textareaSelectionStartState = new d(), this.textareaSelectionEndState = new d(), this.textareaScrollSizeState = new l(), this.textareaClientSizeState = new l(), this.textareaScrollPositionState = new u(), this.suggestionViewListenerKeydown = (e) => this.handleSuggestionViewKeyDown(e), this.suggestionViewState = {
			content: "",
			visible: !1,
			dirty: !1
		}, this.documentListenerClick = (e) => this.handleDocumentClick(e), this.tickAnimationFrameID = 0, this.createdElements = !1, this.connected = !1;
	}
	connectedCallback() {
		this.createdElements ||= (this.container = i("div", n.container, void 0, [
			i("div", n.headerView, void 0, [
				i("div", void 0, void 0, [
					this.headerViewTabInput = i("input", void 0, { type: "text" }),
					this.headerViewTabDropdown = i("button", void 0, void 0, ["▼"]),
					this.headerViewTabSelect = i("select", void 0, { size: "5" })
				]),
				i("div", void 0, void 0, [this.headerViewTabAdd = i("button", void 0, void 0, ["＋"]), this.headerViewTabDel = i("button", void 0, void 0, ["－"])]),
				this.headerViewSelect = i("select")
			]),
			this.linenoView = i("div", n.linenoView, void 0, [this.linenoViewPre = i("pre", void 0, void 0, [this.linenoViewCode = i("code")])]),
			i("div", n.bodyContainer, void 0, [
				this.highlightView = i("div", n.highlightView, void 0, [this.highlightViewPre = i("pre", void 0, void 0, [this.highlightViewCode = i("code")])]),
				this.textarea = i("textarea", "comfy-multiline-input", {
					autocapitalize: "off",
					autocomplete: "off",
					spellcheck: "false",
					"data-capture-wheel": "true"
				}),
				this.suggestionView = i("div", n.suggestionView, void 0, [this.suggestionViewSelect = i("select", void 0, { size: "10" })])
			])
		]), this.appendChild(this.container), !0), this.suggestionViewListenerKeydown = (e) => this.handleSuggestionViewKeyDown(e), this.suggestionViewState = {
			content: "",
			visible: !1,
			dirty: !1
		}, this.worker = new SharedWorker(t), this.worker.port.onmessage = (e) => this.handleWorkerMessage(e), this.tickAnimationFrameID = 0, this.addHeaderViewEvents(), this.addTextareaEvents(), this.addSuggestionViewEvents(), this.addDocumentEvents(), this.connected = !0, this.reflectToTextarea();
	}
	disconnectedCallback() {
		var e = this.headerViewTabState.current, t = this.connected && this.headerViewTabInput ? this.headerViewTabInput.value : this.headerViewTabState.name, n = this.connected && this.textarea ? this.textarea.value : this.textareaContentState.value, r = this.connected && this.textarea ? this.textarea.selectionStart : this.textareaSelectionStartState.position, i = this.connected && this.textarea ? this.textarea.selectionEnd : this.textareaSelectionEndState.position, a = this.textareaScrollPositionState.top, o = this.textareaScrollPositionState.left;
		this.headerViewTabState.storeTab(e, t, n, r, i, a, o), this.textareaContentState.update(n, !1), this.textareaScrollPositionState.reset(), this.connected = !1, this.worker?.port.close(), this.removeDocumentEvents(), this.removeSuggestionViewEvents(), this.removeTextareaEvents(), this.removeHeaderViewEvents();
	}
	get state() {
		var e = this.headerViewTabState.current, t = this.connected && this.headerViewTabInput ? this.headerViewTabInput.value : this.headerViewTabState.name, n = this.connected && this.textarea ? this.textarea.value : this.textareaContentState.value, r = this.connected && this.textarea ? this.textarea.selectionStart : this.textareaSelectionStartState.position, i = this.connected && this.textarea ? this.textarea.selectionEnd : this.textareaSelectionEndState.position, a = this.textareaScrollPositionState.top, o = this.textareaScrollPositionState.left;
		return this.textareaContentState.update(n, !1), this.headerViewTabState.storeTab(e, t, n, r, i, a, o), JSON.stringify({
			text: n,
			selectionStart: r,
			selectionEnd: i,
			scrollTop: a,
			scrollLeft: o,
			tabs: this.headerViewTabState.tabs,
			current: e
		});
	}
	set state(e) {
		let t = {
			text: "",
			selectionStart: 0,
			selectionEnd: 0,
			scrollTop: 0,
			scrollLeft: 0,
			tabs: [{
				name: "--- default ---",
				text: "",
				selectionStart: 0,
				selectionEnd: 0,
				scrollTop: 0,
				scrollLeft: 0
			}],
			current: 0
		};
		try {
			let n = JSON.parse(e);
			s(n) ? (t.text = n.text, t.selectionStart = n.selectionStart, t.selectionEnd = n.selectionEnd, t.scrollTop = n.scrollTop, t.scrollLeft = n.scrollLeft, t.tabs = n.tabs, t.current = n.current) : o(n) ? (t.text = n.text, t.selectionStart = n.selectionStart, t.selectionEnd = n.selectionEnd, t.scrollTop = n.scrollTop, t.scrollLeft = n.scrollLeft, t.tabs[0].text = e, t.tabs[0].selectionStart = n.selectionStart, t.tabs[0].selectionEnd = n.selectionEnd, t.tabs[0].scrollTop = n.scrollTop, t.tabs[0].scrollLeft = n.scrollLeft) : (t.text = e, t.tabs[0].text = e);
		} catch {
			t.text = e;
		}
		this.textareaContentState.update(t.text), this.textareaSelectionStartState.update(a(t.text, t.selectionStart)), this.textareaSelectionEndState.update(a(t.text, t.selectionEnd)), this.textareaScrollPositionState.update(t.scrollTop, t.scrollLeft), this.headerViewTabState.update(t.tabs, t.current), this.connected && this.reflectToTextarea();
	}
	addHeaderViewEvents() {
		this.headerViewTabDropdown.addEventListener("click", this.headerViewTabDropdownListenerClick), this.headerViewTabSelect.addEventListener("change", this.headerViewTabSelectListenerChange), this.headerViewTabAdd.addEventListener("click", this.headerViewTabAddListenerClick), this.headerViewTabDel.addEventListener("click", this.headerViewTabDelListenerClick), this.headerViewSelect.addEventListener("change", this.headerViewListenerChange);
	}
	removeHeaderViewEvents() {
		this.headerViewTabDropdown.removeEventListener("click", this.headerViewTabDropdownListenerClick), this.headerViewTabSelect.removeEventListener("change", this.headerViewTabSelectListenerChange), this.headerViewTabAdd.removeEventListener("click", this.headerViewTabAddListenerClick), this.headerViewTabDel.removeEventListener("click", this.headerViewTabDelListenerClick), this.headerViewSelect.removeEventListener("change", this.headerViewListenerChange);
	}
	isVisibleHeaderViewTabSelect() {
		return this.headerViewTabSelect.style.visibility === "visible";
	}
	visibleHeaderViewTabSelect() {
		this.headerViewTabState.visible || (this.headerViewTabState.visible = !0, this.requestTickAnimationFrame());
	}
	hiddenHeaderViewTabSelect() {
		this.headerViewTabState.visible && (this.headerViewTabState.visible = !1, this.requestTickAnimationFrame());
	}
	focusHeaderViewTabSelect() {
		this.isVisibleHeaderViewTabSelect() && (this.headerViewTabSelect.selectedIndex = 0, this.headerViewTabSelect.scrollTop = 0, this.headerViewTabSelect.focus());
	}
	handleHeaderViewTabDropdownClick(e) {
		this.headerViewTabState.visible ? this.hiddenHeaderViewTabSelect() : (this.headerViewTabState.name = this.headerViewTabInput.value, this.visibleHeaderViewTabSelect()), e.stopPropagation();
	}
	handleHeaderViewTabSelectChange(e) {
		let t = this.headerViewTabState.current, n = this.headerViewTabSelect.selectedIndex;
		if (t !== n) {
			this.headerViewTabState.storeTab(t, this.headerViewTabInput.value, this.textarea.value, this.textarea.selectionStart, this.textarea.selectionEnd, this.textareaScrollPositionState.top, this.textareaScrollPositionState.left);
			var r = this.headerViewTabState.getTab(n);
			r && (this.textareaContentState.update(r.text), this.textareaSelectionStartState.update(a(r.text, r.selectionStart)), this.textareaSelectionEndState.update(a(r.text, r.selectionEnd)), this.textareaScrollPositionState.update(r.scrollTop, r.scrollLeft), this.reflectToTextarea()), this.headerViewTabState.current = n;
		}
		this.headerViewTabState.visible = !1, this.requestTickAnimationFrame(), e.stopPropagation();
	}
	handleHeaderViewTabAddClick(e) {
		this.headerViewTabState.appendTab(), this.requestTickAnimationFrame(), e.stopPropagation();
	}
	handleHeaderViewTabDelClick(e) {
		this.headerViewTabState.removeTab(), this.requestTickAnimationFrame(), e.stopPropagation();
	}
	handleHeaderViewChange(e) {
		let t = parseInt(e.target.value);
		if (0 <= t && t < this.linenoViewState.rows.length) {
			let e = this.linenoViewState.rows[t].top;
			window.requestAnimationFrame(() => {
				this.textarea.scrollTop = e;
			});
		}
	}
	reflectToHeaderView() {
		if (this.headerViewTabState.dirty && (this.headerViewTabInput.value = this.headerViewTabState.name, this.headerViewTabState.visible ? (this.headerViewTabSelect.innerHTML = this.headerViewTabState.content, this.headerViewTabSelect.style.visibility = "visible") : this.headerViewTabSelect.style.visibility !== "hidden" && (this.headerViewTabSelect.style.visibility = "hidden"), this.headerViewTabState.complete()), this.headerViewState.dirty) {
			let e = this.headerViewSelect.selectedIndex;
			this.headerViewSelect.innerHTML = this.headerViewState.content, this.headerViewSelect.selectedIndex = e, this.headerViewState.complete();
		}
	}
	reflectToLinenoView() {
		let e = this.linenoViewState.dirty, t = this.linenoViewState.dirty || this.textareaSelectionStartState.dirty || this.textareaSelectionEndState.dirty;
		if (e) {
			this.linenoViewCode.innerHTML = this.linenoViewState.content;
			let e = this.linenoViewCode.querySelectorAll("span"), t = e.length, n = [];
			for (let r = 0; r < t; r++) {
				let t = e[r];
				n.push({
					top: t.offsetTop,
					bottom: t.offsetTop + t.offsetHeight
				});
			}
			this.linenoViewState.rows = n, this.linenoViewState.dirty = !1;
		}
		if (t) {
			let e = this.textareaSelectionStartState, t = this.textareaSelectionEndState, r = e.row, i = e.row < t.row && t.column === 0 ? t.row - 1 : t.row;
			this.linenoViewCode.querySelectorAll("span." + n.selected).forEach((e) => e.classList.toggle(n.selected, !1)), this.linenoViewCode.querySelectorAll("span:nth-of-type(n+" + (r + 1) + "):nth-of-type(-n+" + (i + 1) + ")").forEach((e) => e.classList.toggle(n.selected, !0));
		}
		this.textareaScrollSizeState.dirty && (this.linenoViewPre.style.height = this.textareaScrollSizeState.height + "px"), this.textareaClientSizeState.dirty && (this.linenoView.style.height = this.textareaClientSizeState.height + "px"), this.textareaScrollPositionState.dirtyTop && (this.linenoView.scrollTop = this.textareaScrollPositionState.top);
	}
	reflectToHighlightView() {
		let e = new l(this.textareaScrollSizeState.width, 0, this.textareaScrollSizeState.dirty), t = new u(0, this.textareaScrollPositionState.left, !1, this.textareaScrollPositionState.dirtyLeft);
		if (this.highlightViewState.dirty || this.textareaClientSizeState.dirty || this.textareaScrollPositionState.dirtyTop) {
			let n = this.textareaScrollPositionState.top, r = n + this.textareaClientSizeState.height, i = Math.max(0, this.linenoViewState.rows.findIndex((e) => n < e.bottom)), a = Math.max(0, this.linenoViewState.rows.findLastIndex((e) => e.top < r));
			(this.highlightViewState.row_start !== i || this.highlightViewState.row_end !== a) && (this.highlightViewState.row_start = i, this.highlightViewState.row_end = a, this.highlightViewState.dirty = !0), (this.highlightViewState.viewport_top !== n || this.highlightViewState.viewport_bottom !== r) && (this.highlightViewState.viewport_top = n, this.highlightViewState.viewport_bottom = r), e.updateHeight((a < this.linenoViewState.rows.length ? this.linenoViewState.rows[a].bottom : 0) - (i < this.linenoViewState.rows.length ? this.linenoViewState.rows[i].top : 0), !0), t.updateTop(n - (i < this.linenoViewState.rows.length ? this.linenoViewState.rows[i].top : 0), !0), this.highlightViewState.dirty && (this.highlightViewCode.innerHTML = this.highlightViewState.rows.slice(i, a + 1).join("\n"), this.highlightViewState.dirty = !1);
		}
		e.dirty && (this.highlightViewPre.style.width = e.width + "px", this.highlightViewPre.style.height = e.height + "px"), this.textareaClientSizeState.dirty && (this.highlightView.style.width = this.textareaClientSizeState.width + "px", this.highlightView.style.height = this.textareaClientSizeState.height + "px"), t.dirtyLeft && (this.highlightView.scrollLeft = t.left), t.dirtyTop && (this.highlightView.scrollTop = t.top);
	}
	addTextareaEvents() {
		this.textarea.addEventListener("keydown", this.textareaListenerKeydown), this.textarea.addEventListener("input", this.textareaListenerInput), this.textarea.addEventListener("scroll", this.textareaListenerScroll), this.textareaResizeObserver.observe(this.textarea), this.textarea.addEventListener("selectionchange", this.textareaListenerSelectionchange);
	}
	removeTextareaEvents() {
		this.textarea.removeEventListener("keydown", this.textareaListenerKeydown), this.textarea.removeEventListener("input", this.textareaListenerInput), this.textarea.removeEventListener("scroll", this.textareaListenerScroll), this.textareaResizeObserver.unobserve(this.textarea), this.textareaResizeObserver.disconnect(), this.textarea.removeEventListener("selectionchange", this.textareaListenerSelectionchange);
	}
	handleTextareaKeyDown(e) {
		if (!(e.defaultPrevented || e.repeat)) {
			if (e.ctrlKey || e.metaKey) e.key === "/" && (this.toggleComment(), e.preventDefault());
			else if (this.isVisibleSuggestionView()) {
				if (e.key === "Tab") this.hiddenSuggestionView(), this.insertValue("    "), e.preventDefault();
				else if (e.key === "Escape" || e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp") this.hiddenSuggestionView();
				else if (e.key === "ArrowDown") this.focusSuggestionView(), e.preventDefault();
				else if (e.key === "Enter") {
					let t = this.getSelectSuggestionWord(0);
					t && (this.hiddenSuggestionView(), this.textarea.focus(), this.applySuggestionWordToTextarea(t), e.preventDefault());
				}
			} else e.key === "Tab" && (this.insertValue("    "), e.preventDefault());
		}
	}
	handleTextareaInput(e) {
		this.requestTickAnimationFrame(), this.postWorkerInput();
	}
	handleTextareaScroll(e) {
		this.requestTickAnimationFrame();
	}
	handleTextareaReSize(e) {
		this.requestTickAnimationFrame();
	}
	handleTextareaSelectionchange(e) {
		this.requestTickAnimationFrame();
	}
	reflectToTextarea() {
		this.textareaContentState.dirty && this.textarea && (this.textarea.value = this.textareaContentState.value, this.textarea.selectionStart = this.textareaSelectionStartState.position, this.textarea.selectionEnd = this.textareaSelectionEndState.position, this.postWorkerUpdate()), (this.textareaScrollPositionState.dirtyTop || this.textareaScrollPositionState.dirtyLeft) && this.textarea && (this.textarea.scrollTop = this.textareaScrollPositionState.top, this.textarea.scrollLeft = this.textareaScrollPositionState.left);
	}
	storeTextareaValue() {
		this.textareaContentState.update(this.textarea.value);
	}
	reflectedTextareaValue() {
		this.textareaContentState.complete();
	}
	storeTextareaSelection() {
		let e = this.textarea.selectionStart, t = this.textarea.selectionEnd, n = this.textarea.value, r = a(n, e), i = a(n, t);
		this.textareaSelectionStartState.update(r), this.textareaSelectionEndState.update(i);
	}
	reflectedTextareaSelection() {
		this.textareaSelectionStartState.complete(), this.textareaSelectionEndState.complete();
	}
	storeTextareaScrollSize() {
		let e = this.textarea.scrollWidth, t = this.textarea.scrollHeight;
		this.textareaScrollSizeState.update(e, t);
	}
	reflectedTextareaScrollSize() {
		this.textareaScrollSizeState.complete();
	}
	storeTextareaClientSize() {
		let e = this.textarea.clientWidth, t = this.textarea.clientHeight;
		this.textareaClientSizeState.update(e, t);
	}
	reflectedTextareaClientSize() {
		this.textareaClientSizeState.complete();
	}
	storeTextareaScrollPosition() {
		let e = this.textarea.scrollTop, t = this.textarea.scrollLeft;
		this.textareaScrollPositionState.updateTop(e), this.textareaScrollPositionState.updateLeft(t);
	}
	reflectedTextareaScrollPosition() {
		this.textareaScrollPositionState.completeTop(), this.textareaScrollPositionState.completeLeft();
	}
	toggleComment() {
		let e = this.textarea.selectionStart, t = this.textarea.selectionEnd, n = this.textarea.value, r = [n.substring(0, e).lastIndexOf("\n")].reduce((e, t) => t === -1 ? e : t + 1, 0), i = [n.substring(0, t).lastIndexOf("\n"), n.indexOf("\n", t)].reduce((e, n) => n !== -1 && r < n && t - 1 <= n && n < e ? n : e, n.length), a = n.substring(r, i).split("\n"), o = a.reduce((e, t) => e || !t.trimStart().startsWith("//"), !1), s = a.map((e) => e.replace(/^(\s*)(.*)/, "$1").length).reduce((e, t, n) => n === 0 || t < e ? t : e, 0), c = e, l = t;
		if (o) for (let n = 0, i = r; n < a.length; n++) {
			let r = a[n];
			a[n] = " ".repeat(s) + "// " + r.substring(s), i < e && (c += 3), i < t && (l += 3), i += r.length + 1;
		}
		else for (let n = 0, i = r; n < a.length; n++) {
			let r = a[n];
			a[n] = r.replace(/\/\/\s?/, (n) => (i < e && (c -= n.length), i < t && (l -= n.length), "")), i += r.length + 1;
		}
		this.textarea.value = n.substring(0, r) + a.join("\n") + n.substring(i), this.textarea.selectionStart = c, this.textarea.selectionEnd = l, this.requestTickAnimationFrame(), this.postWorkerUpdate();
	}
	insertValue(e, t, n) {
		t ??= this.textarea.selectionStart, n ??= this.textarea.selectionEnd;
		let r = this.textarea.value;
		this.textarea.value = r.substring(0, t) + e + r.substring(n), this.textarea.selectionStart = this.textarea.selectionEnd = t + e.length, this.requestTickAnimationFrame(), this.postWorkerUpdate();
	}
	applySuggestionWordToTextarea(e) {
		let t = this.textarea.value, n = this.textarea.selectionStart, i = this.textarea.selectionEnd;
		for (let e = n - 1; 0 <= e && !r(t.charAt(e)); n = e--);
		for (; i < t.length && !r(t.charAt(i)); i++);
		let a = e + (t.charAt(i) === "," ? "" : ",");
		this.insertValue(a, n, i);
	}
	addSuggestionViewEvents() {
		this.suggestionViewSelect.addEventListener("keydown", this.suggestionViewListenerKeydown);
	}
	removeSuggestionViewEvents() {
		this.suggestionViewSelect.removeEventListener("keydown", this.suggestionViewListenerKeydown);
	}
	handleSuggestionViewKeyDown(e) {
		if (!(e.defaultPrevented || e.repeat)) {
			if (e.key === "Escape") this.hiddenSuggestionView(), this.textarea.focus(), e.preventDefault();
			else if (e.key === "Backspace") this.hiddenSuggestionView(), this.textarea.focus(), e.preventDefault(), e.stopPropagation();
			else if (e.key === "Enter") {
				let t = this.getSelectSuggestionWord();
				t && (this.hiddenSuggestionView(), this.textarea.focus(), this.applySuggestionWordToTextarea(t), e.preventDefault());
			}
		}
	}
	reflectToSuggestionView() {
		if (this.textareaContentState.dirty || this.suggestionViewState.dirty) {
			let e = this.highlightViewCode.querySelector("span.caret");
			this.suggestionViewState.visible && e ? (this.suggestionViewSelect.innerHTML = this.suggestionViewState.content, this.suggestionView.style.visibility !== "visible" && (this.suggestionViewSelect.selectedIndex = -1, this.suggestionViewSelect.scrollTop = 0), this.suggestionView.style.top = e.offsetTop + e.offsetHeight - this.highlightView.scrollTop + "px", this.suggestionView.style.left = e.offsetLeft - this.highlightView.scrollLeft + "px", this.suggestionView.style.visibility = "visible") : this.suggestionView.style.visibility === "visible" && (this.suggestionView.style.visibility = "hidden");
		}
		this.suggestionViewState.dirty = !1;
	}
	isVisibleSuggestionView() {
		return this.suggestionView.style.visibility === "visible";
	}
	hiddenSuggestionView() {
		this.suggestionViewState.visible && (this.suggestionViewState.visible = !1, this.suggestionViewState.dirty = !0, this.requestTickAnimationFrame());
	}
	focusSuggestionView() {
		this.isVisibleSuggestionView() && (this.suggestionViewSelect.selectedIndex = 0, this.suggestionViewSelect.scrollTop = 0, this.suggestionViewSelect.focus());
	}
	getSelectSuggestionWord(e) {
		return e ??= this.suggestionViewSelect.selectedIndex, 0 <= e && e < this.suggestionViewSelect.options.length ? this.suggestionViewSelect.options[e].value : null;
	}
	addDocumentEvents() {
		document.addEventListener("click", this.documentListenerClick);
	}
	removeDocumentEvents() {
		document.removeEventListener("click", this.documentListenerClick);
	}
	handleDocumentClick(e) {
		this.headerViewTabSelect.contains(e.target) || this.hiddenHeaderViewTabSelect(), this.suggestionView.contains(e.target) || this.hiddenSuggestionView();
	}
	handleWorkerMessage(e) {
		this.headerViewState.content !== e.data.headerViewHtml && (this.headerViewState.update(e.data.headerViewHtml), this.requestTickAnimationFrame()), this.linenoViewState.content !== e.data.linenoViewHtml && (this.linenoViewState.content = e.data.linenoViewHtml, this.linenoViewState.dirty = !0, this.requestTickAnimationFrame()), this.highlightViewState.content !== e.data.highlightViewHtml && (this.highlightViewState.content = e.data.highlightViewHtml, this.highlightViewState.rows = e.data.highlightViewHtml.split("\n"), this.highlightViewState.dirty = !0, this.requestTickAnimationFrame()), this.suggestionViewState.content !== e.data.suggestionViewHtml && (this.suggestionViewState.content = e.data.suggestionViewHtml, this.suggestionViewState.visible = e.data.suggestionViewHtml.length !== 0, this.suggestionViewState.dirty = !0, this.requestTickAnimationFrame());
	}
	postWorkerInput() {
		let e = this.textarea.selectionStart, t = this.textarea.selectionEnd, n = this.textarea.value;
		this.worker.port.postMessage({
			suggestion: !0,
			selectionStart: e,
			selectionEnd: t,
			text: n
		});
	}
	postWorkerUpdate() {
		let e = this.textarea.selectionStart, t = this.textarea.selectionEnd, n = this.textarea.value;
		this.worker.port.postMessage({
			suggestion: !1,
			selectionStart: e,
			selectionEnd: t,
			text: n
		});
	}
	requestTickAnimationFrame() {
		this.tickAnimationFrameID !== 0 && (window.cancelAnimationFrame(this.tickAnimationFrameID), this.tickAnimationFrameID = 0), this.tickAnimationFrameID = window.requestAnimationFrame((e) => this.handleTickAnimationFrame(e));
	}
	handleTickAnimationFrame(e) {
		this.tickAnimationFrameID = 0, this.storeTextareaValue(), this.storeTextareaSelection(), this.storeTextareaScrollSize(), this.storeTextareaClientSize(), this.storeTextareaScrollPosition(), this.reflectToHeaderView(), this.reflectToLinenoView(), this.reflectToHighlightView(), this.reflectToSuggestionView(), this.reflectedTextareaValue(), this.reflectedTextareaSelection(), this.reflectedTextareaScrollSize(), this.reflectedTextareaClientSize(), this.reflectedTextareaScrollPosition();
	}
};
// src/index.ts
customElements.define("yossq236-custom-editor-element", m), e.registerExtension({
	name: "yossq236.TagPromptNode",
	setup: async (e) => {
		let t = document.createElement("link");
		t.rel = "stylesheet", t.type = "text/css", t.href = "/extensions/tag_prompt/assets/index.css", document.head.appendChild(t);
	},
	getCustomWidgets: async (e) => ({ "YOSSQ236-CUSTOM-EDITOR": (e, t, n, r, i) => {
		let a = document.createElement("yossq236-custom-editor-element");
		return { widget: e.addDOMWidget(t, n[0], a, {
			getValue: () => a.state,
			setValue: (e) => {
				a.state = e;
			}
		}) };
	} })
});
