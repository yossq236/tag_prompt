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
	constructor(e, t = !1) {
		this._value = e, this._dirty = t;
	}
	update(e, t = !0, n = !1) {
		(this._value !== e || n) && (this._value = e, this._dirty = t);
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
}, l = class extends c {
	constructor() {
		super("");
	}
}, u = class {
	_width;
	_height;
	constructor(e = 0, t = 0, n = !1) {
		this._width = new c(e, n), this._height = new c(t, n);
	}
	update(e, t) {
		this._width.update(e), this._height.update(t);
	}
	updateWidth(e, t = !1) {
		this._width.update(e, t);
	}
	updateHeight(e, t = !1) {
		this._height.update(e, t);
	}
	complete() {
		this._width.complete(), this._height.complete();
	}
	get width() {
		return this._width.value;
	}
	get height() {
		return this._height.value;
	}
	get dirty() {
		return this._width.dirty || this._height.dirty;
	}
}, d = class {
	_top;
	_left;
	constructor(e = 0, t = 0, n = !1, r = !1) {
		this._top = new c(e, n), this._left = new c(t, r);
	}
	update(e, t, n = !1) {
		this.updateTop(e, n), this.updateLeft(t, n);
	}
	updateTop(e, t = !1) {
		this._top.update(e, !0, t);
	}
	updateLeft(e, t = !1) {
		this._left.update(e, !0, t);
	}
	reset() {
		this._top._dirty = !0, this._left._dirty = !0;
	}
	complete() {
		this.completeTop(), this.completeLeft();
	}
	completeTop() {
		this._top.complete();
	}
	completeLeft() {
		this._left.complete();
	}
	get top() {
		return this._top.value;
	}
	get left() {
		return this._left.value;
	}
	get dirtyTop() {
		return this._top.dirty;
	}
	get dirtyLeft() {
		return this._left.dirty;
	}
}, f = class {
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
}, p = class {
	_tabs;
	_current;
	_visible;
	_dirtyName;
	_dirtyVisible;
	constructor() {
		this._tabs = Array({
			name: "--- default ---",
			text: "",
			selectionStart: 0,
			selectionEnd: 0,
			scrollTop: 0,
			scrollLeft: 0
		}), this._current = 0, this._visible = !1, this._dirtyName = !1, this._dirtyVisible = !1;
	}
	update(e, t) {
		this._tabs = e, this._current = t, this._dirtyName = !0;
	}
	updateName() {
		this._dirtyName = !0;
	}
	updateVisible(e) {
		this._visible !== e && (this._visible = e, this._dirtyVisible = !0);
	}
	complete() {
		this._dirtyName = !1, this._dirtyVisible = !1;
	}
	get current() {
		return this._current;
	}
	set current(e) {
		this._current = e;
	}
	get name() {
		return 0 <= this._current && this._current < this._tabs.length ? this._tabs[this._current].name : "";
	}
	get visible() {
		return this._visible;
	}
	get dirtyName() {
		return this._dirtyName;
	}
	get dirtyVisible() {
		return this._dirtyVisible;
	}
	getTabs() {
		return this._tabs;
	}
	getTab(e) {
		if (0 <= e && e < this._tabs.length) return this._tabs[e];
	}
	storeTab(e, t, n, r, i, a, o) {
		if (0 <= e && e < this._tabs.length) {
			let s = this._tabs[e];
			s.name = t, s.text = n, s.selectionStart = r, s.selectionEnd = i, s.scrollTop = a, s.scrollLeft = o;
		}
	}
	storeName(e, t) {
		0 <= e && e < this._tabs.length && this._tabs[e].name !== t && (this._tabs[e].name = t);
	}
	appendTab() {
		this._tabs.push({
			name: "--- new ---",
			text: "",
			selectionStart: 0,
			selectionEnd: 0,
			scrollTop: 0,
			scrollLeft: 0
		}), this._current = this._tabs.length - 1;
	}
	removeTab() {
		1 < this._tabs.length && 0 <= this._current && this._current < this._tabs.length && (this._tabs.splice(this._current, 1), this._current = Math.min(this._current, this._tabs.length - 1));
	}
	getDowndownContent() {
		return this._tabs.map((e, t) => `<option value="${t}">${e.name}</option>`).join("");
	}
}, m = class extends c {
	constructor() {
		super("");
	}
}, h = class {
	_content;
	_dirty;
	_rows;
	constructor() {
		this._content = "", this._dirty = !1, this._rows = [];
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
	reflectContent(e) {
		e.innerHTML = this._content;
		let t = e.querySelectorAll("span"), n = t.length, r = [];
		for (let e = 0; e < n; e++) {
			let n = t[e];
			r.push({
				top: n.offsetTop,
				bottom: n.offsetTop + n.offsetHeight
			});
		}
		this._rows = r;
	}
	getViewportTopAtRow(e, t = NaN) {
		return 0 <= e && e < this._rows.length ? this._rows[e].top : t;
	}
	getViewportBottomAtRow(e, t = NaN) {
		return 0 <= e && e < this._rows.length ? this._rows[e].bottom : t;
	}
	getStartRowAtViewportTop(e) {
		return Math.max(0, this._rows.findIndex((t) => e < t.bottom));
	}
	getEndRowAtViewportBottom(e) {
		return Math.max(0, this._rows.findLastIndex((t) => t.top < e));
	}
}, g = class {
	_content;
	_rows;
	_viewport_top;
	_viewport_bottom;
	_viewport_top_row;
	_viewport_bottom_row;
	_dirty;
	constructor() {
		this._content = "", this._rows = [], this._viewport_top = 0, this._viewport_bottom = 0, this._viewport_top_row = 0, this._viewport_bottom_row = 0, this._dirty = !1;
	}
	updateContent(e) {
		this._content = e, this._rows = e.split("\n"), this._dirty = !0;
	}
	updateViewport(e, t) {
		(this._viewport_top !== e || this._viewport_bottom !== t) && (this._viewport_top = e, this._viewport_bottom = t);
	}
	updateViewportRow(e, t) {
		(this._viewport_top_row !== e || this._viewport_bottom_row !== t) && (this._viewport_top_row = e, this._viewport_bottom_row = t, this._dirty = !0);
	}
	complete() {
		this._dirty = !1;
	}
	get dirty() {
		return this._dirty;
	}
	reflectContent(e) {
		e.innerHTML = this._rows.slice(this._viewport_top_row, this._viewport_bottom_row + 1).join("\n");
	}
}, _ = class {
	_content;
	_visible;
	_dirty;
	constructor() {
		this._content = "", this._visible = !1, this._dirty = !1;
	}
	updateContent(e) {
		this._content !== e && (this._content = e, this._visible = e.length !== 0, this._dirty = !0);
	}
	complete() {
		this._dirty = !1;
	}
	get content() {
		return this._content;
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
}, v = class extends HTMLElement {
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
	textareaValueState;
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
		super(), this.headerViewTabDropdownListenerClick = (e) => this.handleHeaderViewTabDropdownClick(e), this.headerViewTabSelectListenerChange = (e) => this.handleHeaderViewTabSelectChange(e), this.headerViewTabAddListenerClick = (e) => this.handleHeaderViewTabAddClick(e), this.headerViewTabDelListenerClick = (e) => this.handleHeaderViewTabDelClick(e), this.headerViewTabState = new p(), this.headerViewListenerChange = (e) => this.handleHeaderViewChange(e), this.headerViewState = new m(), this.linenoViewState = new h(), this.highlightViewState = new g(), this.textareaListenerKeydown = (e) => this.handleTextareaKeyDown(e), this.textareaListenerInput = (e) => this.handleTextareaInput(e), this.textareaListenerScroll = (e) => this.handleTextareaScroll(e), this.textareaResizeObserver = new ResizeObserver((e) => this.handleTextareaReSize(e)), this.textareaListenerSelectionchange = (e) => this.handleTextareaSelectionchange(e), this.textareaValueState = new l(), this.textareaSelectionStartState = new f(), this.textareaSelectionEndState = new f(), this.textareaScrollSizeState = new u(), this.textareaClientSizeState = new u(), this.textareaScrollPositionState = new d(), this.suggestionViewListenerKeydown = (e) => this.handleSuggestionViewKeyDown(e), this.suggestionViewState = new _(), this.documentListenerClick = (e) => this.handleDocumentClick(e), this.tickAnimationFrameID = 0, this.createdElements = !1, this.connected = !1;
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
		]), this.appendChild(this.container), !0), this.suggestionViewListenerKeydown = (e) => this.handleSuggestionViewKeyDown(e), this.suggestionViewState = new _(), this.worker = new SharedWorker(t), this.worker.port.onmessage = (e) => this.handleWorkerMessage(e), this.tickAnimationFrameID = 0, this.addHeaderViewEvents(), this.addTextareaEvents(), this.addSuggestionViewEvents(), this.addDocumentEvents(), this.connected = !0, this.reflectToTextarea();
	}
	disconnectedCallback() {
		var e = this.headerViewTabState.current, t = this.connected && this.headerViewTabInput ? this.headerViewTabInput.value : this.headerViewTabState.name, n = this.connected && this.textarea ? this.textarea.value : this.textareaValueState.value, r = this.connected && this.textarea ? this.textarea.selectionStart : this.textareaSelectionStartState.position, i = this.connected && this.textarea ? this.textarea.selectionEnd : this.textareaSelectionEndState.position, a = this.textareaScrollPositionState.top, o = this.textareaScrollPositionState.left;
		this.headerViewTabState.storeTab(e, t, n, r, i, a, o), this.textareaValueState.update(n, !1), this.textareaScrollPositionState.reset(), this.connected = !1, this.worker?.port.close(), this.removeDocumentEvents(), this.removeSuggestionViewEvents(), this.removeTextareaEvents(), this.removeHeaderViewEvents();
	}
	get state() {
		var e = this.headerViewTabState.current, t = this.connected && this.headerViewTabInput ? this.headerViewTabInput.value : this.headerViewTabState.name, n = this.connected && this.textarea ? this.textarea.value : this.textareaValueState.value, r = this.connected && this.textarea ? this.textarea.selectionStart : this.textareaSelectionStartState.position, i = this.connected && this.textarea ? this.textarea.selectionEnd : this.textareaSelectionEndState.position, a = this.textareaScrollPositionState.top, o = this.textareaScrollPositionState.left;
		return this.textareaValueState.update(n, !1), this.headerViewTabState.storeTab(e, t, n, r, i, a, o), JSON.stringify({
			text: n,
			selectionStart: r,
			selectionEnd: i,
			scrollTop: a,
			scrollLeft: o,
			tabs: this.headerViewTabState.getTabs(),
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
		this.textareaValueState.update(t.text), this.textareaSelectionStartState.update(a(t.text, t.selectionStart)), this.textareaSelectionEndState.update(a(t.text, t.selectionEnd)), this.textareaScrollPositionState.update(t.scrollTop, t.scrollLeft), this.headerViewTabState.update(t.tabs, t.current), this.connected && this.reflectToTextarea();
	}
	addHeaderViewEvents() {
		this.headerViewTabDropdown.addEventListener("click", this.headerViewTabDropdownListenerClick), this.headerViewTabSelect.addEventListener("change", this.headerViewTabSelectListenerChange), this.headerViewTabAdd.addEventListener("click", this.headerViewTabAddListenerClick), this.headerViewTabDel.addEventListener("click", this.headerViewTabDelListenerClick), this.headerViewSelect.addEventListener("change", this.headerViewListenerChange);
	}
	removeHeaderViewEvents() {
		this.headerViewTabDropdown.removeEventListener("click", this.headerViewTabDropdownListenerClick), this.headerViewTabSelect.removeEventListener("change", this.headerViewTabSelectListenerChange), this.headerViewTabAdd.removeEventListener("click", this.headerViewTabAddListenerClick), this.headerViewTabDel.removeEventListener("click", this.headerViewTabDelListenerClick), this.headerViewSelect.removeEventListener("change", this.headerViewListenerChange);
	}
	visibleHeaderViewTabSelect() {
		this.headerViewTabState.visible || (this.headerViewTabState.updateVisible(!0), this.requestTickAnimationFrame());
	}
	hiddenHeaderViewTabSelect() {
		this.headerViewTabState.visible && (this.headerViewTabState.updateVisible(!1), this.requestTickAnimationFrame());
	}
	storeTab(e) {
		this.headerViewTabState.storeTab(e, this.headerViewTabInput.value, this.textarea.value, this.textarea.selectionStart, this.textarea.selectionEnd, this.textareaScrollPositionState.top, this.textareaScrollPositionState.left);
	}
	loadTab(e) {
		let t = this.headerViewTabState.getTab(e);
		t && (this.textareaValueState.update(t.text), this.textareaSelectionStartState.update(a(t.text, t.selectionStart)), this.textareaSelectionEndState.update(a(t.text, t.selectionEnd)), this.textareaScrollPositionState.update(t.scrollTop, t.scrollLeft), this.headerViewTabState.updateName(), this.reflectToTextarea());
	}
	handleHeaderViewTabDropdownClick(e) {
		this.headerViewTabState.visible ? this.hiddenHeaderViewTabSelect() : (this.headerViewTabState.storeName(this.headerViewTabState.current, this.headerViewTabInput.value), this.visibleHeaderViewTabSelect()), e.stopPropagation();
	}
	handleHeaderViewTabSelectChange(e) {
		let t = this.headerViewTabState.current, n = this.headerViewTabSelect.selectedIndex;
		t !== n && (this.storeTab(t), this.headerViewTabState.current = n, this.loadTab(n)), this.headerViewTabState.updateVisible(!1), this.requestTickAnimationFrame(), e.stopPropagation();
	}
	handleHeaderViewTabAddClick(e) {
		let t = this.headerViewTabState.current;
		this.headerViewTabState.appendTab(), this.storeTab(t), this.loadTab(this.headerViewTabState.current), e.stopPropagation();
	}
	handleHeaderViewTabDelClick(e) {
		this.headerViewTabState.removeTab(), this.loadTab(this.headerViewTabState.current), e.stopPropagation();
	}
	handleHeaderViewChange(e) {
		let t = parseInt(e.target.value), n = this.linenoViewState.getViewportTopAtRow(t);
		isNaN(n) || window.requestAnimationFrame(() => {
			this.textarea.scrollTop = n;
		});
	}
	reflectToHeaderView() {
		if (this.headerViewTabState.dirtyName && (this.headerViewTabInput.value = this.headerViewTabState.name), this.headerViewTabState.dirtyVisible && (this.headerViewTabState.visible ? (this.headerViewTabSelect.innerHTML = this.headerViewTabState.getDowndownContent(), this.headerViewTabSelect.style.visibility = "visible") : this.headerViewTabSelect.style.visibility !== "hidden" && (this.headerViewTabSelect.style.visibility = "hidden")), this.headerViewTabState.complete(), this.headerViewState.dirty) {
			let e = this.headerViewSelect.selectedIndex;
			this.headerViewSelect.innerHTML = this.headerViewState.value, this.headerViewSelect.selectedIndex = e, this.headerViewState.complete();
		}
	}
	reflectToLinenoView() {
		let e = this.linenoViewState.dirty, t = this.linenoViewState.dirty || this.textareaSelectionStartState.dirty || this.textareaSelectionEndState.dirty;
		if (e && (this.linenoViewState.reflectContent(this.linenoViewCode), this.linenoViewState.complete()), t) {
			let e = this.textareaSelectionStartState, t = this.textareaSelectionEndState, r = e.row, i = e.row < t.row && t.column === 0 ? t.row - 1 : t.row;
			this.linenoViewCode.querySelectorAll("span." + n.selected).forEach((e) => e.classList.toggle(n.selected, !1)), this.linenoViewCode.querySelectorAll("span:nth-of-type(n+" + (r + 1) + "):nth-of-type(-n+" + (i + 1) + ")").forEach((e) => e.classList.toggle(n.selected, !0));
		}
		this.textareaScrollSizeState.dirty && (this.linenoViewPre.style.height = this.textareaScrollSizeState.height + "px"), this.textareaClientSizeState.dirty && (this.linenoView.style.height = this.textareaClientSizeState.height + "px"), this.textareaScrollPositionState.dirtyTop && (this.linenoView.scrollTop = this.textareaScrollPositionState.top);
	}
	reflectToHighlightView() {
		let e = new u(this.textareaScrollSizeState.width, 0, this.textareaScrollSizeState.dirty), t = new d(0, this.textareaScrollPositionState.left, !1, this.textareaScrollPositionState.dirtyLeft);
		if (this.highlightViewState.dirty || this.textareaClientSizeState.dirty || this.textareaScrollPositionState.dirtyTop) {
			let n = this.textareaScrollPositionState.top, r = n + this.textareaClientSizeState.height, i = this.linenoViewState.getStartRowAtViewportTop(n), a = this.linenoViewState.getEndRowAtViewportBottom(r);
			this.highlightViewState.updateViewport(n, r), this.highlightViewState.updateViewportRow(i, a), e.updateHeight(this.linenoViewState.getViewportBottomAtRow(a, 0) - this.linenoViewState.getViewportTopAtRow(i, 0), !0), t.updateTop(n - this.linenoViewState.getViewportTopAtRow(i, 0), !0);
		}
		this.highlightViewState.dirty && (this.highlightViewState.reflectContent(this.highlightViewCode), this.highlightViewState.complete()), e.dirty && (this.highlightViewPre.style.width = e.width + "px", this.highlightViewPre.style.height = e.height + "px"), this.textareaClientSizeState.dirty && (this.highlightView.style.width = this.textareaClientSizeState.width + "px", this.highlightView.style.height = this.textareaClientSizeState.height + "px"), t.dirtyLeft && (this.highlightView.scrollLeft = t.left), t.dirtyTop && (this.highlightView.scrollTop = t.top);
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
		this.textareaValueState.dirty && this.textarea && (this.textarea.value = this.textareaValueState.value, this.textarea.selectionStart = this.textareaSelectionStartState.position, this.textarea.selectionEnd = this.textareaSelectionEndState.position, this.postWorkerUpdate()), (this.textareaScrollPositionState.dirtyTop || this.textareaScrollPositionState.dirtyLeft) && this.textarea && (this.textarea.scrollTop = this.textareaScrollPositionState.top, this.textarea.scrollLeft = this.textareaScrollPositionState.left);
	}
	storeTextareaValue() {
		this.textareaValueState.update(this.textarea.value);
	}
	reflectedTextareaValue() {
		this.textareaValueState.complete();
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
		if (this.textareaValueState.dirty || this.suggestionViewState.dirty) {
			let e = this.highlightViewCode.querySelector("span.caret");
			this.suggestionViewState.visible && e ? (this.suggestionViewSelect.innerHTML = this.suggestionViewState.content, this.suggestionView.style.visibility !== "visible" && (this.suggestionViewSelect.selectedIndex = -1, this.suggestionViewSelect.scrollTop = 0), this.suggestionView.style.top = e.offsetTop + e.offsetHeight - this.highlightView.scrollTop + "px", this.suggestionView.style.left = e.offsetLeft - this.highlightView.scrollLeft + "px", this.suggestionView.style.visibility = "visible") : this.suggestionView.style.visibility === "visible" && (this.suggestionView.style.visibility = "hidden");
		}
		this.suggestionViewState.complete();
	}
	isVisibleSuggestionView() {
		return this.suggestionView.style.visibility === "visible";
	}
	hiddenSuggestionView() {
		this.suggestionViewState.visible && (this.suggestionViewState.visible = !1, this.requestTickAnimationFrame());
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
		this.headerViewState.update(e.data.headerViewHtml), this.linenoViewState.update(e.data.linenoViewHtml), this.highlightViewState.updateContent(e.data.highlightViewHtml), this.suggestionViewState.updateContent(e.data.suggestionViewHtml), (this.headerViewState.dirty || this.linenoViewState.dirty || this.highlightViewState.dirty || this.suggestionViewState.dirty) && this.requestTickAnimationFrame();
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
customElements.define("yossq236-custom-editor-element", v), e.registerExtension({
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
