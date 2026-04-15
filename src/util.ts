import { defineCustomElement, markRaw, nextTick, reactive, ref, shallowReactive, Teleport, toRaw, triggerRef, type Component, type ComponentInternalInstance, type DefineComponent, type Raw } from "vue";
import TextBlock from "./components/TextBlock.vue";
import TextPart from "./components/TextPart.vue";
import FakeCursor from "./components/FakeCursor.vue";
import CB_List from "./components/containers/CB_List.vue";
import Empty from "./components/Empty.vue";
import CB_Image from "./components/containers/CB_Image.vue";
import V_TB_Icon from "./components/parts/V_TB_Icon.vue";
import CB_TableCell from "./components/containers/CB_TableCell.vue";
import CB_Table from "./components/containers/CB_Table.vue";
import CTB_Icon2 from "./components/parts/CTB_Icon2.vue";
import { setGMXMY, useGlobalStore } from "./stores/global";

import { activeScratchPadFile, InMemoryWorkspace, joinPath, LocalWorkspace, normalizePath, openedScratchPadFiles, RemoteWorkspace, resolvePath, saveFile, scratchPadWorkspaces, splitPath, Workspace } from "./file_system";
import { db, ensurePermission, FolderManager } from "./db";
import { getIconData } from "./file_icon_reg";
import type { DropdownItem } from "./components/composables/dropdown";
import { Hist, type HAType as CoreHAType, HistAction } from "./history";
import { getBaseSerializeCtx, isMacOS } from "./util2";
import { ContextTree, type ContextCheckCtx } from "./context_tree";
import CB_Toggle from "./components/containers/CB_Toggle.vue";
import type { OpenedFile } from "./files/opened_files";
import { setFileSaved, useFileStore, type FileOpenable } from "./stores/files";
import JSZip from "@progress/jszip-esm";
import CB_Header from "./components/containers/CB_Header.vue";
import CB_Checklist from "./components/containers/CB_Checklist.vue";
import CB_Li from "./components/containers/CB_Li.vue";
import CTB_Link from "./components/parts/CTB_Link.vue";
import { isColorBlack } from "./themes/color_util";
import CB_Video from "./components/containers/CB_Video.vue";
import CB_VideoItem from "./components/containers/CB_VideoItem.vue";
import CB_HR from "./components/containers/CB_HR.vue";
import { loginProm } from "./stores/network";
import type { BlockCommonSerializedData, CommonSerializedData, CreateHistChange, ModifyHistChange, MoveHistChange, PartCommonSerializedData, RemoveHistChange } from "./types/core_types";
import CB_DrawItem from "./components/containers/CB_DrawItem.vue";
import CB_Draw from "./components/containers/CB_Draw.vue";
// import { HA_IndentBy } from "./history_actions";

export const debug = localStorage.getItem("debug") ?? false;

export let TMPDEBUG = false;

export function removeFromList<T>(ar: T[], item?: T, ...inPlace: T[]) {
	if (!item) return {i:-1};
	let i = ar.indexOf(item);
	if (i != -1) ar.splice(i, 1, ...inPlace);
	return {i};
}
export function removeFromListPred<T>(ar: T[], f: (item: T) => boolean, ...inPlace: T[]) {
	let i = ar.findIndex(f);
	if (i != -1) ar.splice(i, 1, ...inPlace);
	return {i};
}

export function ev<T>(v?:(()=>T)|T,def?:T){
    if(typeof v == "function"){
		let v2 = (v as ()=>T)();
		return v2 == undefined ? def : v2;
	}
    return v == undefined ? def : v;
}

export function comparePaths(a: number[], b: number[]) {
	const len = Math.min(a.length, b.length);
	for (let i = 0; i < len; i++) {
		if (a[i] < b[i]) return -1;
		if (a[i] > b[i]) return 1;
	}
	return a.length - b.length;
}
export function comparePathsNeutral(a: number[], b: number[]) {
	const len = Math.min(a.length, b.length);
	for (let i = 0; i < len; i++) {
		if (a[i] < b[i]) return -1;
		if (a[i] > b[i]) return 1;
	}
	return 0;
}

export type LogicalPos = {
	part: B_TextPart,
	si: number;
};
/**
 * returns [normalizedStart, normalizedEnd, final, origin, reversed]
 */
export function normalizeSelection(logicalStart: LogicalPos, logicalEnd: LogicalPos): [LogicalPos, LogicalPos, LogicalPos, LogicalPos, boolean] {
	let part1 = logicalStart.part;
	let part2 = logicalEnd.part;

	let part1Path = part1.getPath();
	let part2Path = part2.getPath();
	let dir = comparePaths(part1Path, part2Path);
	if (dir == 0) dir = (logicalStart.si - logicalEnd.si);
	// console.log(part1Path,part2Path,dir);
	if (dir > 0) {
		// let tmp = part2;
		// part2 = part1;
		// part1 = tmp;

		// let tmp2 = part2Si;
		// part2Si = part1Si;
		// part1Si = tmp2;

		return [logicalEnd, logicalStart, logicalEnd, logicalStart, true];
	}

	return [logicalStart, logicalEnd, logicalEnd, logicalStart, false];
}
type GetSelectableNodesOps = {
	onlyTextNodes?: boolean;
};
export function getSelectableNodesInRange(startNode: Node, endNode: Node, ops: GetSelectableNodesOps = {}) {
	if (startNode == endNode) return [startNode];

	const range = document.createRange();
	range.setStart(startNode, 0);
	range.setEnd(endNode, endNode.textContent?.length ?? 0);

	const root = range.commonAncestorContainer;

	const walker = document.createTreeWalker(
		root,
		NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
		// NodeFilter.SHOW_TEXT,
		{
			acceptNode(node) {
				// console.log(node);

				if (node.nodeType === Node.TEXT_NODE) {
					if (node.textContent?.length == 0) return NodeFilter.FILTER_REJECT; // NOTE: is this good or bad here???? -- it's nice to trim out the random empty nodes but it seems like it isn't causing issues now for blank lines when it did in the past
					return range.intersectsNode(node)
						? NodeFilter.FILTER_ACCEPT
						: NodeFilter.FILTER_REJECT;
				}

				// if (node instanceof HTMLElement && node.hasAttribute("data-inline-widget")) {
				// if (node instanceof HTMLElement && node.classList.contains("part-icon")) {
				// if (node instanceof HTMLElement && node.classList.contains("part-icon")) {
				if (node instanceof HTMLElement && !node.classList.contains("part-txt") && !node.classList.contains("block-txb") && node.hasAttribute("data-ab")) {
					if (ops.onlyTextNodes) if (!node.hasAttribute("data-tb")) return NodeFilter.FILTER_SKIP; // only keeps text and text-block parts
					return range.intersectsNode(node)
						? NodeFilter.FILTER_ACCEPT
						: NodeFilter.FILTER_REJECT;
				}

				return NodeFilter.FILTER_SKIP;
				// return NodeFilter.FILTER_REJECT;
			}
		}
	);

	const result: (Text | HTMLElement)[] = [];
	let node = walker.nextNode();

	while (node) {
		// console.log("find",node);
		result.push(node as any);
		node = walker.nextNode();
	}

	return result;
}
export function getTextRects(node: Node, startSi: number, endSi: number): Rect[] {
	// let text = (node.textContent ?? "").replace(/[\s\u200B]/g,"");
	// if(text == ""){
	//     endSi = startSi = 0;
	// }

	// create tiny range
	let r = document.createRange();
	startSi = Math.min(startSi, node.textContent?.length ?? 0); // fixes issue where double clicking to select word right after icon caused error but it still doesn't render properly
	endSi = Math.min(endSi, node.textContent?.length ?? 0);
	r.setStart(node, startSi);
	r.setEnd(node, endSi);

	let ar: Rect[] = [];

	// collect
	let rects = r.getClientRects();
	let i = 0;
	for (const re of rects) {
		let last = ar[i - 1];
		if (last) {
			if (last.x == re.x && last.y == re.y) continue; // skip dups
		}
		let w = re.width;

		if (w == 0) {
			if (node.textContent == zws) w = 5;
			else continue;
		}

		ar.push({
			// start:false,
			// end:false,
			x: re.x,
			y: re.y,
			// x:re.x + scrollX,
			// y:re.y + scrollY,
			w,
			h: re.height
		});

		i++;
	}

	// console.log("rects",rects,startSi,endSi,node);

	return ar;
}
export function getSelectionRects(logicalStart: LogicalPos, logicalEnd: LogicalPos) {
	let note = cursor.note;
	if (!note) return [];

	const [start, end] = normalizeSelection(logicalStart, logicalEnd);

	// -- an attempt to fix double clicking after non-text text part
	// start.si = Math.min(start.si,start.part.len);
	// if(start.si == start.part.len){
	// 	let next = start.part.getNext() as B_TextPart;
	// 	if(!next) return [];
	// 	start.part = next;
	// 	start.si = 0;
	// }
	// end.si = Math.min(end.si,end.part.len);

	// console.log("normal",start,end);

	const startDom = start.part.getNode();
	const endDom = end.part.getNode();
	if (!startDom || !endDom) return [];

	const selectableNodes = getSelectableNodesInRange(startDom, endDom);
	// console.log("sel nodes",selectableNodes);

	const rects: Rect[] = [];

	for (const node of selectableNodes) {
		if (node.nodeType === Node.TEXT_NODE) {

			let startOffset = 0;
			let endOffset = node.textContent?.length ?? 0;

			if (node == startDom) startOffset = start.si;
			if (node == endDom) endOffset = end.si;
			// 

			// const { startOffset, endOffset } = computeOffsets(node, start, end);
			// rects.push(...getRectsForTextNode(node, startOffset, endOffset));
			rects.push(...getTextRects(node, startOffset, endOffset));
		}

		// else if (node instanceof HTMLElement && node.hasAttribute("data-inline-widget")) {
		else if (node instanceof HTMLElement) {
			if (node.hasAttribute("data-tb")) {
				let part = note.getPartByElm(node);
				if (part) rects.push(...part.getInlineRects());
				else console.warn("no part found", part, node);
			}
			else if (node.hasAttribute("data-b")) {
				let block = note.getBlockByElm(node);
				if (block) rects.push(...block.getInlineRects());
				else console.warn("no block found", block, node);
			}
		}
	}

	// Add block widgets
	// for (const block of getBlocksBetween(start.block, end.block)) {
	//     if (block.type === "image") {
	//         rects.push(...block.getBlockRects());
	//     }
	// }

	return rects;
}

////

let useVerbose = false;

export let zws = "\u200B";
let dontRemoveZWS = false;
// let zws = " ";

// export const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });
export function isHighSurrogate(charCode: number) {
	return charCode >= 0xD800 && charCode <= 0xDBFF;
}
export function isLowSurrogate(charCode: number) {
	return charCode >= 0xDC00 && charCode <= 0xDFFF;
}
(window as any).isHighSurrogate = isHighSurrogate;
(window as any).isLowSurrogate = isLowSurrogate;

export class BlockLineItem {
	constructor(part: B_TextPart, text: string) {
		this.part = part;
		this.text = text;
	}
	part: B_TextPart;
	text: string;
}

type Edit = {
	part: B_TextPart;
	start: number; // to keep or trim? probably to keep -- actually it's trim now
	end: number;
	isBefore: boolean; // if this is true then the new TP will be inserted before the kept TP
};

export type Rect = {
	x: number;
	y: number;
	w: number;
	h: number;
};

/**
 * Block parsing result
 */
export type BlockParseRes = {};

type BlockParent = Block<any> | undefined;
export abstract class Block<T extends (Block<any> | void)> {
	userRemovable(){
		if(!cursor.context.get("userRemovable")) return false;
		return true;
	}
	/**
	 * When it's empty enough that when you paste something here then remove it first, but not empty enough that it should be cleaned up out of the note
	 */
	isReplaceable(){
		return false;
	}
	cleanupChildren(){
		let change = false;
		for(const c of [...this.getChildren() as Block<any>[]]){
			if(c.isEmptyAndRemovable()){
				c.removeSelf();
				change = true;
			}
		}
		return change;
	}
	canAddChild(c:Block<any>){
		return true;
	}
	canRemoveChild(c:Block<any>){
		return true;
	}
	getActiveHA(){
		return this.note?.hist.active;
	}
	addModifyChangeSync(){
		let ha = this.getActiveHA();
		if(!ha){
			ha = this.note?.hist.start("stray-modify");
		}
		if(ha) return [ha,ha.addChangeSync("modify",this)] as [HistAction,ModifyHistChange];
		else return [undefined,undefined];
	}
	addCreateChangeSync(){
		let ha = this.getActiveHA();
		if(!ha){
			ha = this.note?.hist.start("stray-create");
		}
		if(ha) return [ha,ha.addChangeSync("create",this,null!,null!)] as [HistAction,CreateHistChange];
		else return [undefined,undefined];
	}
	addRemoveChangeSync(oldParBid?:number,oldInd?:number){
		let ha = this.getActiveHA();
		if(!ha){
			ha = this.note?.hist.start("stray-remove");
		}
		if(ha) return [ha,ha.addChangeSync("remove",this,oldParBid,oldInd)] as [HistAction,RemoveHistChange];
		else return [undefined,undefined];
	}
	addMoveChangeSync(oldParBid:number,oldInd:number){
		let ha = this.getActiveHA();
		if(!ha){
			ha = this.note?.hist.start("stray-move");
		}
		if(ha) return [ha,ha.addChangeSync("move",this,oldParBid,oldInd)] as [HistAction,MoveHistChange];
		else return [undefined,undefined];
	}

	// lastRestoredState = -1;

	clearChildren(dontRemoveSelf=true){
		this.dontCallRemoveSelf = dontRemoveSelf;
		for(const c of [...this.getChildren()] as Block<any>[]){
			c.removeSelf();
		}
		this.dontCallRemoveSelf = false;
	}
	
	constructor(parent: BlockParent) {
		this.parent = parent;
		// this.note = ("note" in window ? note : undefined); // TODO: for now

		if (!(this instanceof Note)) { // TODO: maybe find a more efficient way to do this
			if (!this.note) this.bid = -1;
			else {
				if (this.note.customBID != undefined) {
					this.bid = this.note.customBID;
					this.note.customBID = undefined; // reset it right after because it only needs to be used once
				}
				else {
					this.bid = this.note.blockI++;
					// console.log(this.note.blockMap,this.note);
					while (this.note.blockMap.has(this.bid)) {
						this.bid = ++this.note.blockI;
					}
				}
				// console.log("setting...",this.bid,this.constructor.name);
				this.note.blockMap.set(this.bid, this); // temp?
			}
		}

		if(this.bid != -1){
			// let dd = this.getActiveHA()?.addChangeSync("create",this) as CreateHistChange;
			// let preData:Partial<CreateHistChange> = {
			// 	state:undefined,
			// 	parBid:this.parent?.bid ?? -1,
			// 	ind:this.parent?.getChildIndex(this) ?? -1
			// };
			// setTimeout(async ()=>{
			// 	if(this.exists()){
			// 		// (async ()=>{
			// 			let ctx = getBaseSerializeCtx();
			// 			let state = await this.serializeBase(ctx);
			// 			this.note?.hist.preStates.set(this.bid,state);
			// 			if(dd){
			// 				dd.state = state;
			// 				dd.parBid = this.parent?.bid ?? -1;
			// 				dd.ind = this.parent?.getChildIndex(this) ?? -1;
			// 			}
			// 		// })();
			// 	}
			// 	else{
			// 		console.warn("didn't exist after creating block",this.bid);
			// 	}
			// },0);
		}
	}
	abstract comp: Component;
	bid = -1;

	dontAddToHist = false;

	onAdded(dir:"after"|"before",beside?:Block<any>){
		
	}
	static onPostAddedTmpMap = new Map<number,Set<Block<any>>>();
	onPostAdded(dir:"after"|"before",beside?:Block<any>){
		// console.log("post added",dir,this.bid,beside?.bid,this.exists(),this.getId()); // DEBUG
		if(this.exists()){
			let [ha,dd] = this.addCreateChangeSync();
			if(dd && ha){
				// console.log("setting vars...");
				dd.parBid = this.parent?.bid ?? -1;
				dd.ind = this.parent?.getChildIndex(this) ?? -1;
				(async ()=>{
					let ctx = getBaseSerializeCtx();
					let state = await this.serializeBase(ctx);
					dd.state = state;
					this.note?.hist.preStates.set(this.bid,state); // NOTE: is this really needed here?

					// check to scoot back if needed to make sure the parent is added before any of its children...
					if("c" in state && state.c){
						let changed = false;
						for(let i = 0; i < ha.changes.length; i++){
							let c = ha.changes[i];
							if(c.mode == "custom") continue;
							if(c.bid == dd.bid) break; // if it passes itself then don't have to check
							if(state.c.includes(c.bid)){ // we've found the first instance of a child, now let's insert right before it
								changed = true;
								let oldI = ha.changes.indexOf(dd);
								if(oldI != -1) ha.changes.splice(oldI,1); // don't have to worry about adjust i since it'll never go past oldI
								ha.changes.splice(i,0,dd);
								break;
							}
						}

						// vvv - if we moved the create change back, we might now have deletes in front of it when they need to be behind..? -- but that might screw up insert indexes here and there, agh
						if(changed){

						}
					}
				})();
			}
		}
		else{
			console.warn("didn't exist after creating block",this.bid);
		}

		// 

		// this[dir == "after" ? "getNext" : "getPrevious"]()?.fireEvt("onNeighborChanged",dir == "after" ? 1 : -1,"add",beside);

		if(this.indent != 0 && this.indentData.type == IndentType.number){ // NOTE: TEMP! and hardcoded
			this._updateIndentInfo();
		}
	}
	onPostAdded_after(part:Block<any>|undefined,...newPart:Block<any>[]){
		for(const c of newPart){
			c.onPostAdded("after",part);
		}
	}
	onPostAdded_before(part:Block<any>|undefined,...newPart:Block<any>[]){
		for(const c of newPart){
			c.onPostAdded("before",part);
		}
	}
	onChildAdded(child:Block<T>):boolean{
		return true;
	}

	async focusFirstPart(noDelay = false, endOfPart=false, isLast=false) {
		if(this instanceof B_TextPart){
			if (!noDelay) await wait(0);
			let i = 0;
			if(endOfPart) i = this.len;
			cursor.gotoPart(this,i);
			return;
		}
		// let p = undefined as B_TextPart|undefined;
		// let loop = (b:Block<any>)=>{
		// 	if(b instanceof B_Text){
		// 		p = b.getFirstChild();
		// 		return true;
		// 	}
		// 	else for(const c of b.getChildren()){
		// 		if(loop(c)) return true;
		// 	}
		// };
		// loop(this);
		let p = isLast ? this.note?._loopParts(-1,this) : this.note?._loopParts(1,this); // <-- NEW: hopefully this is okay
		if(!p){
			console.warn("no part to focus");
			return;
		}
		if (!noDelay) await wait(0);
		let i = 0;
		if(endOfPart) i = p.len;
		cursor.gotoPart(p, i);
	}

	async serializeBase(c: SerializeContext): Promise<CommonSerializedData> {
		let base: BlockCommonSerializedData = {
			_: this.getId(), // type
			// any other properties that are unique to blocks like date modified
			// d: undefined, // <-- not sure why this.serialize() was called twice, it should be blank here i think //await this.serialize(c), // custom data that is unique to this type
			d: await this.serialize(c), // <-- just going to leave it like this for now
			c: this.getChildren().map(v => v ? v.bid : undefined).filter(v => v != undefined),

			// _ref:this.getElm()
		};
		if (base.c?.length == 0) delete base.c;
		if (this.indent != 0) base.ind = this.indent;
		if(this.indentData.type != IndentType.none) base.indType = this.indentData.type;
		if(this.indentData.i != 0) base.indI = this.indentData.i;
		if(this.indentData.check == true) base.indC = this.indentData.check;

		// 
		c.base = base;
		base.d = await this.serialize(c);
		if (JSON.stringify(base.d) == "{}") delete base.d; // some space opti

		return base;
	}
	async serialize(c: SerializeContext) {
		return {};
	};
	async parse(parent: Block<any>|undefined, c: ParseContext, data: any): Promise<boolean> {
		if ("c" in c.base) {
			this.indent = c.base.ind ?? 0;
			this.indentData.type = c.base.indType ?? 0;
			this.indentData.i = c.base.indI ?? 0;
			this.indentData.check = c.base.indC ?? false;
			// quick cleanup
			if(this.indent != 0 && this.indentData.type == IndentType.none) this.indentData.type = IndentType.bullet;
			// 
			this._updateIndentInfo();
		}

		// this.lastRestoredState = Date.now(); // hopefully this isn't too performance intensive

		return true;
	};
	// abstract parse(parent:Block<any>,c:ParseContext,data:any):BlockParseRes|undefined;

	abstract getId(): string;

	selected = false; // <-- maybe temp for now

	indent = 0; // the indent level
	indentData:{
		type:IndentType;
		check:boolean;
		i:number;
	} = {
		type:IndentType.none,
		i:0,
		check:false
	};
	listRef: any;
	indentBy(amt: number, goToFirstAfter=false) {
		if(!this.note) return;
		// this.note.hist.accumulate = true;
		// let ha = new HA_IndentBy();
		// this.note.hist.start(ha);

		// let ho = new HO_IndentBy();
		// // this.note.hist.addOp(ho);
		// ha.add(ho);
		// ho.finish(amt,goToFirstAfter);
		// this.note.hist.accumulate = false;
		
		let lastIndent = this.indent;
		this.indent += amt;
		// console.warn("------BACKSPACE CHANGE INDENT",this.indent);
		if(this.indent <= 0){
			this.indent = 0;
			this.indentData.type = IndentType.none;
			this.indentData.i = 0;
			this.indentData.check = false;
			this.addModifyChangeSync(); // <-- just in case
		}
		if(this.indent == lastIndent) return; // no change
		this.note?.applyAction("change indent");

		if(!this._updateIndentInfo()){
			// this.getNext()?._updateIndentInfo(); // <-- seems to fix a lot of the problems but not when doing undo/redo hmm
		}

		// setTimeout(()=>{
		// 	if(this.indent != 0) this._updateIndentInfo(); // <-- again just in case
		// });

		this.addModifyChangeSync();
		
		let waits:Promise<any>[] = [];
		if(goToFirstAfter) waits.push(wait(0).then(() => {
			cursor.gotoPart(cursor.part as B_TextPart, 0);
		}));
		waits.push(wait(0).then(()=>{
			cursor.moveToCursor();
		}));
		Promise.all(waits).then(()=>{
			// actually finished
			// this.note?.hist.finish();
		});
	}

	isEmptyAndRemovable(){
		return this.getChildrenLength() == 0;
	}

	parent?: Block<Block<T>>;
	_note?: Note;
	get note() {
		// if (!this._note) this._note = note;
		// if (!this._note) this._note = cursor.note;
		// return this._note;

		if(!this.parent) return this._note;

		let spot = this.parent as Block<any> | undefined;
		while (spot?.parent) {
			spot = spot.parent;
		}
		if (spot instanceof Note) return spot as Note | undefined;
		return undefined;
	}
	set note(v: Note | undefined) {
		this._note = v;
	}

	/**
	 * Returns itself if it's a block, but if it's a TB/text part then return its parent
	 */
	getBlock():Block<any>|undefined {
		if (this instanceof B_TextPart) return this.parent;
		return this;
	}

	abstract getNextChild(child: T): T | undefined;
	abstract getPreviousChild(child: T): T | undefined;
	abstract getFirstChild(): T | undefined;
	abstract getLastChild(): T | undefined;
	abstract getChildIndex(child: T): number;

	getIndex(){
		return this.parent?.getChildIndex(this);
	}

	/**
	 * Get this block's next sibling
	 */
	getNext() {
		return this.parent?.getNextChild(this);
	}

	/**
	 * Get this block's previous sibling
	 */
	getPrevious() {
		return this.parent?.getPreviousChild(this);
	}

	getNextAvailableTextPart(child: T) {
		let curParent = this as Block<T> | undefined;
		let curChild = child;
		while (true) {
			let next = curParent?.getNextChild(curChild);
			if (!next) {
				curParent = curParent?.getNext();
			}
		}
	}

	getPath() {
		let ar: number[] = [];
		let spot = this as Block<any> | undefined;
		while (spot) {
			if (spot.parent) ar.unshift(spot.parent.getChildIndex(spot));
			else break;
			spot = spot.parent;
		}
		return ar;
	}
	/**
	 * Get list of blocks up from this block to the root, not including the note
	 */
	getBlockPath() {
		let ar: Block<any>[] = [];
		let spot = this.parent as Block<any> | undefined;
		while (spot) {
			ar.push(spot);
			spot = spot.parent;
			if(spot instanceof Note) break;
		}
		return ar;
	}

	applyContextCheck(ctx:ContextCheckCtx){

	}

	_removeCantAddParts(...newPart:Block<any>[]){
		// console.log("testing can't add",this.getId());
		for(const p of [...newPart]){
			// if(this.getId() == "table") console.log("test",p,this.canAddChild(p));
			if(!this.canAddChild(p)){
				// console.log("can't");
				let ind = newPart.indexOf(p);
				if(ind != -1) newPart.splice(ind,1);
			}
		}
	}
	addAfter(part: Block<any>|undefined, ...newPart: Block<any>[]) {
		this._removeCantAddParts(...newPart);
		for(const p of [...newPart]){
			if(!this.onChildAdded(p) || !this.canAddChild(p)){
				let ind = newPart.indexOf(p);
				if(ind != -1) newPart.splice(ind,1);
				// alert("SPLICE - "+ind+" - "+p.bid+" - "+this.bid+" - "+this.getId());
				p.parent = this.parent;
				this.parent?.addAfter(this,p);
				continue;
			}
			p.onAdded("after",part);
		}
		return newPart;
	}
	addBefore(part: Block<any>|undefined, ...newPart: Block<any>[]) {
		this._removeCantAddParts(...newPart);
		for(const p of newPart){
			if(!this.onChildAdded(p) || !this.canAddChild(p)){
				let ind = newPart.indexOf(p);
				if(ind != -1) newPart.splice(ind,1);
				p.parent = this.parent;
				this.parent?.addBefore(this,p);
				continue;
			}
			p.onAdded("before",part);
		}
		return newPart;
	}
	addChild(...newPart:Block<any>[]){
		this.addAfter(undefined,...newPart);
	}
	addChildAtIndex(i:number|undefined,...newPart:Block<any>[]){
		if(i == undefined) i = this.getChildrenLength();
		let child = this.getChildren()[i];
		if(!child) this.addChild(...newPart);
		else this.addAfter(child,...newPart);
	}
	addChildBeforeIndex(i:number|undefined,...newPart:Block<any>[]){
		if(i == undefined) i = this.getChildrenLength();
		let child = this.getChildren()[i];
		if(!child) this.addChild(...newPart);
		else this.addBefore(child,...newPart);
	}

	addAfterThis(...newPart: Block<any>[]) {
		if (this.parent) this.parent.addAfter(this, ...newPart);
	}
	addBeforeThis(...newPart: Block<any>[]) {
		if (this.parent) this.parent.addBefore(this, ...newPart);
	}

	/**
	 * Use this for moving function where you want to remove the part from the old parent without it reseting itself -- maybe?
	 */
	dontCallRemoveSelf = false;
	onRemoveSelf(): boolean | void {
		// this.note?.removeBlock(this);

		// also remove all children properly...
		let list = [...this.getChildren() as Block<any>[]];
		for(const c of list){
			c.removeSelf();
		}

		// this.getPrevious()?.fireEvt("onNeighborChanged",-1,"remove",this); // <-- just disabling these for now because they may hurt performance
		// this.getNext()?.fireEvt("onNeighborChanged",1,"remove",this);
	};
	abstract removeChild(child: T): void;
	abstract getChildren(): T[];
	getChildAt(i:number){
		return this.getChildren()[i];
	}
	getChildrenLength() {
		return this.getChildren().length;
	}
	removeSelf() {

		if(!this.note?.hist.running){
			if(!this.parent?.canRemoveChild(this)){
				console.error(">>>> can't remove this child");
				return;
			}
		}
		
		// this.getActiveHA()?.addChangeSync("remove",this);
		// this.addRemoveChangeSync();
		// console.log("DELETE from preStates",this.bid);
		// this.note?.hist.preStates.delete(this.bid); // <-- is this good here? -- NOPE! it's handled by the finish method of the activeHA, that way it can store the value before it's gone in it's own preStates list!
		
		let propagate = true;
		if (!this.dontCallRemoveSelf) {
			let res = this.onRemoveSelf();
			if (res === false) return; // <-- does this go here?
			if (res === true) {
				propagate = false;
				// console.log(".... not propagating...");
			}
		}
		// console.trace("remove self",this);
		this.addRemoveChangeSync(); // <-- this way it's after its children get removed?
		// console.log("DELETE from preStates",this.bid); // DEBUG important debug statement

		if (this.parent) {
			let ind = this.parent.getChildIndex(this);
			this.parent.removeChild(this);
			if(!this.note?.skipOnChildRemoved) if (propagate) this.parent.onChildWasRemoved(this, ind);
		}
	}

	// 

	// Block Events
	/**
	 * This event fires when pressing backspace at the start of a part that takes you into this one.
	 * 
	 * Meaning you were in "part2" of "part1part2" and you ... oh but you can't actually be in that position hahaha, ok for later...
	 * Actually, yes you can in special cases you can have an "si" value of 0
	 * 
	 * Return true to consume (used in certain cases)
	 */
	onBackspaceInto(from: Block<any>): boolean | void {

	};

	onBackspaceFirst(from: Block<any>) {
		return false; // false means non consuming, go on to onBackspaceInto
	}

	onChildWasRemoved<E>(child: E, i: number) {
		// console.log("on child was removed",this);
		if (this.getChildrenLength() == 0) {
			this.removeSelf();
		}
	}

	/**
	 * Fires on current cursor.part and returns true or false whether it successfully did an action
	 */
	backspace(i: number, isDelete = false, checkForSel = true) {
		return false;
	}


	moveTo(newParent: Block<any>, i?: number) {
		let n = this.note;
		if(!n) return;
		console.log("MOVE TO:",this.bid,newParent.bid,i);
		let oldParBid = this.parent?.bid ?? -1;
		let oldInd = this.parent?.getChildIndex(this) ?? -1;

		let oldPar = this.parent;
		let oldParParBid = this.parent?.parent?.bid ?? -1;
		let oldParInd = this.parent?.parent?.getChildIndex(this.parent) ?? -1;

		n.hist.dontAdd = true;
		// this.dontAddToHist = true;

		let par = newParent;
		if (this instanceof B_TextPart && !(newParent instanceof B_Text)) {
			let list = [...newParent.getChildren()].reverse();
			let cont = list.find(v => v instanceof B_Text);
			if (!cont) {
				par = new B_Text(newParent, false);
				newParent.addAfterThis(par);
			}
			else {
				par = cont;
			}
		}

		// // loop children
		// for(const c of [...this.getChildren() as Block<any>[]]){
		// 	let ind = this.getChildIndex(c as any);
		// 	c.moveTo(this,ind);
		// }

		let list = par.getChildren();
		// if (i == undefined) i = list.length - 1;
		if (i == undefined) i = list.length;
		this.dontCallRemoveSelf = true;
		this.removeSelf(); // remove itself from old parent
		this.dontCallRemoveSelf = false;
		this.parent = par; // set the new parent
		// let n = this.note;
		if(n){
			n.blockMap.set(this.bid,this);
			if(this instanceof B_TextPart) n.partMap.set(this.pid,this); // <-- maybe temp? hopefully fixes problem where moving parts would delete them out of the block map bc of the removeSelf() above

			// also... they need to get added back into the preStates map
			// (async ()=>{
			// 	console.log("... add back to preStates after moving",this.bid);
			// 	n.hist.preStates.set(this.bid,await this.serializeBase(getBaseSerializeCtx()));
			// })();
		}
		// par.addAfter(list[i], this); // add it to the new parent
		par.addBefore(list[i], this); // add it to the new parent

		n.hist.dontAdd = false;
		// this.dontAddToHist = false;

		this.addMoveChangeSync(oldParBid,oldInd);

		if(oldPar && !oldPar?.exists()){
			oldPar.addRemoveChangeSync(oldParParBid,oldParInd);
		}
		
		// let dat = await navigator.clipboard.read();
		// dat[0].types


		// // loop children
		// for(const c of [...this.getChildren() as Block<any>[]]){
		// 	let ind = this.getChildIndex(c as any);
		// 	c.moveTo(this,ind);
		// }
	}

	// 

	getInlineRects(): Rect[] {
		return [];
	}

	getElm() {
		return this.note?.editor?.querySelector<HTMLElement>(`.block[data-bid="${this.bid}"]`);
	}

	/**
	 * Get the root block in this block's hierarchy (besides note)
	 */
	getRootBlock() {
		let spot = this as Block<any>;
		while (spot.parent && spot.parent != this.note) {
			spot = spot.parent;
		}
		return spot;
	}

	exists() {
		return this.note?.blockMap.has(this.bid);
	}

	with(f: (b: this) => void) {
		f(this);
		return this;
	}

	// 

	canMovePartsInto(from: Block<any>) {
		return true;
	}

	// 

	/**
	 * Can select... as in can this Block be selected or does it get skipped and use its parts instead?
	 */
	canSelect(){
		return false;
	}
	/**
	 * Specifically from clicking
	 */
	canSelectWithClick(){
		return false;
	}
	getSelectionRect():Rect|undefined{
		return;
	}

	// 

	/**
	 * This will be set for the duration of any generic event context functions being called... like onTab, onClearTab, onEmptyTextBlockEnter()...
	 */
	c!:GenericEventCtx;
	
	/**
	 * On pressing tab/shift+tab anywhere
	 */
	onTab(dir:number){
		// return false; // <-- false means don't consume
	}
	/**
	 * On ctrl+backspace at start
	 */
	onClearTab(){
		
	}

	onEmptyTextBlockEnter(){
		
	}

	onNeighborChanged(dir:number,change:"add"|"remove",other:Block<any>|undefined){
		// non consuming check for counted lists...
		// if(other && other.indent != 0){
		// 	other._updateIndentInfo();
		// }
		// if(this && this.indent != 0){
		// 	this._updateIndentInfo();
		// }
		// 
	}
	_updateIndentInfo(force=false){
		if(!this.note?.hist.started) return;

		if(this.indent != 0){
			if(this.indentData.type == IndentType.none) this.indentData.type = IndentType.bullet; // <-- NOTE: just a bandaid fix for now -- hmm doesn't seem to actually do anything lol -- or maybe now
		}
		
		let end = ()=>{
			let next = this.getNext();
			if(!next) return;
			if(next?.indent != 0 && next.indentData.type == this.indentData.type) this.getNext()?._updateIndentInfo();
		};
		// console.log("update");
		if(this.indent == 0 && !force){
			end();
			this.getNext()?._updateIndentInfo(); // <-- fixes problem with deleting indent and then updating lower number lists counters and then making it work with undo/redo too
			return;
		}

		let res = false;
		if(this.indentData || force){
			if(this.indentData.type == IndentType.number || force){
				let spot = this as Block<any>|undefined;
				let i = 0;
				while(spot){
					// spot.indent == this.indent && spot.indentData.type == this.indentData.type
					if(spot.indent == this.indent) i++;
					spot = spot.getPrevious();

					if(!spot) break;
					if(spot.indent < this.indent) break;
					if(spot.indent == this.indent && spot.indentData.type != this.indentData.type) break;
				}
				this.indentData.i = i;
				this.addModifyChangeSync(); // <-- just in case
				// console.error("UPDATE INDENT INFO...",this.getElm()); // DEBUG
				res = true;
			}
		}

		end();
		return res;
	}

	// super versions / wrapper versions -- deprecated hopefully in favor of fireEvt system
	// _onTab(dir:number){
	// 	if(this.parent && !this.parent.onTab(dir)) return false;
	// 	return this.onTab(dir);
	// }
	// _onClearTab(){
	// 	if(this.parent && !this.parent.onClearTab()) return false;
	// 	return this.onClearTab();
	// }

	fireEvt<E extends keyof typeof Block.prototype>(key:E,...args:Parameters<typeof Block.prototype[E]>){
		// let a:Exclude<Parameters<typeof Block.prototype['onTab']>,Parameters<typeof Block.prototype['onTab']>['0']>;
		// let b:Parameters<typeof Block.prototype['onTab']>['0']
		
		if(!this.note?.hist.started) return;
		
		let c:GenericEventCtx = {
			done:false
		};
		
		let spot = this as Block<any>|undefined;
		while(spot){
			spot.c = c;
			spot[key](...args);
			spot.c = undefined!; // <-- maybe we should just leave it...?
			if(c.done) break;
			spot = spot.parent;
		}

		console.log("done evt",key,c);

		return c;
	}

	// 

	async moveVertically(by:number,noMouse=false,into=false){
		let b = this;
		if(!b?.parent) return;

		let par = b.parent;
		let tar:number|undefined = undefined;
		let parList:Block<any>[] = [];

		// 
		let par2 = par.parent as Block<any>|undefined;
		while(par2){
			parList.push(par2);
			par2 = par2.parent;
		}
		// 

		// vvv - this algorithm isn't done but does work in some cases moving into a block but not out of
		if(into){
			console.log("EXPERIMENTAL, you shouldn't be using this feature",by);
			let prev = by < 0 ? this.getPrevious() : this.getNext();
			if(prev){
				console.log("prev",prev.getElm());
				while(prev && !prev.canAddChild(this)){
					prev = prev.parent as Block<any> | undefined;
					if(prev && parList.includes(prev)){
						let next = prev[by > 0 ? "getNext" : "getPrevious"]() as Block<any>|undefined;
						if(!next){
							prev = prev.parent?.getNext() as Block<any>|undefined;
						}
						else{
							next = this.note?._loopParts(by > 0 ? 1 : -1,next);
							prev = next;
						}
					}
				}
				if(prev){
					par = prev as Block<Block<T>>;
					if(by < 0){
						tar = par.getChildrenLength();
					}
					else{
						tar = 0;
					}
				}
			}
		}

		let ind = b.getIndex();

		if(tar == undefined){
			if(ind == undefined) return;
			let children = b.parent.getChildren();
			tar = ind + by;
			if(tar < 0) tar = 0;
			else if(tar >= children.length) tar = children.length-1;
			
		}

		if(tar == ind && par == b.parent) return;


		cursor.note?.hist.dontAdd
		cursor.startHA("move-block-vertically");
		this.moveTo(par,tar);

		this.getPrevious()?._updateIndentInfo();
		if(!noMouse){
			await wait(0);
			cursor.moveToCursor();
			cursor.flagUpdateSel();
		}

		return true;
	}

	replaceWith(f:(par?:Block<any>)=>Block<any>){
		let b = f(this.parent);
		this.addAfterThis(b);
		this.removeSelf();
		b.focusFirstPart();
	}

	async clone(newParent?:Block<any>,children=true){
		if(!newParent) return;

		let state = await this.serializeBase(getBaseSerializeCtx());

		const reg = blockReg.get(this.getId());
		if(!reg) return;
		let b = new reg(newParent);
		// newParent.addChild(b); // <-- hmm

		let pc:ParseContext = {
			base:state,
			v:1
		};
		await b.parse(newParent,pc,state.d ?? {});

		if(children){
			for(const c of this.getChildren()){
				let c2 = await (c as Block<any>).clone(b,true);
				if(!c2){
					console.warn("couldn't clone child when cloning block");
					continue;
				}
				b.addChild(c2);
			}
		}

		return b;
	}

	// parts:B_TextPart[] = [];
	// lines:BlockLineItem[][] = shallowReactive([]);

	// testDelete(){
	// 	if(this.parts.length == 0){
	// 		let ind2 = note.lines.indexOf(this);
	// 		if(ind2 == -1){
	// 			console.warn("tried to remove this BLOCK but it wasn't in the note's list of lines...?? ignoring...");
	// 			return;
	// 		}
	// 		note.lines.splice(ind2,1);
	// 	}
	// }

	// genLines(){
	// 	return;

	// 	this.lines.splice(0,this.lines.length); // clear it without losing pointer

	// 	let currentLine:BlockLineItem[] = [];
	// 	let currentLineWidth = 0;
	// 	let maxWidth = 200;
	// 	let curItem:BlockLineItem;

	// 	for(const part of this.parts){
	// 		curItem = new BlockLineItem(part,"");
	// 		currentLine.push(curItem);
	// 		const words = part._text.split(" ");
	// 		for(const word of words){
	// 			let w = measureTextWidth(word+" ");
	// 			if(currentLineWidth + w > maxWidth){
	// 				this.lines.push([...currentLine]);
	// 				currentLine = [];
	// 				currentLineWidth = 0;
	// 				curItem = new BlockLineItem(part,"");
	// 				currentLine.push(curItem);
	// 			}
	// 			else{
	// 				curItem.text += word+" ";
	// 				currentLineWidth += w;
	// 			}
	// 		}
	// 	}

	// 	this.lines.push([...currentLine]);

	// 	console.log("lines:",this.lines);
	// }

	// balance them so there isn't one super large one
	// breakupParts(){
	// 	return;
	// 	console.log(":: breaking up parts for:",this);

	// 	// let maxLen = 10; // chars
	// 	let maxLen = 1000; // chars

	// 	for(const part of this.parts){
	// 		if(part._text.length <= maxLen) continue;

	// 		let text = part._text.substring(maxLen);
	// 		console.log("CHANGE:",part.text,part._text.substring(0,maxLen));
	// 		part.text = part._text.substring(0,maxLen); // first part done, now to make new ones with remaining text...

	// 		let lastPart = part;

	// 		while(text.length != 0){
	// 			if(text.length > maxLen){
	// 				let newText = text.substring(0,maxLen);
	// 				text = text.substring(maxLen);
	// 				let sub = lastPart.cloneWithText(newText);

	// 				let ind = this.parts.indexOf(lastPart);
	// 				console.log("creating sub with:",newText,ind);
	// 				if(ind == -1) console.error("ind was -1, don't know where to put the new part");
	// 				if(ind == -1) ind = this.parts.length-1;
	// 				this.parts.splice(ind+1,0,sub);

	// 				lastPart = sub;
	// 			}
	// 			else{
	// 				let sub = lastPart.cloneWithText(text);

	// 				let ind = this.parts.indexOf(lastPart);
	// 				console.log("creating sub (END) with:",text,ind);
	// 				if(ind == -1) console.error("ind was -1, don't know where to put the new part");
	// 				if(ind == -1) ind = this.parts.length-1;
	// 				this.parts.splice(ind+1,0,sub);

	// 				lastPart = sub;
	// 				break;
	// 			}
	// 		}	
	// 	}		
	// }
}

export type GenericEventCtx = {
	done:boolean; // false default
	by?:Block<any>;
};

export abstract class ContainerBlock extends Block<any> {
	constructor(parent: BlockParent) {
		super(parent);
		// if(!this.startsEmpty()) this.list = [
		// 	createBlankTextBlock(this),
		// ];
		if(!this.startsEmpty()) this.addAfter(createBlankTextBlock(this));
	}

	startsEmpty(){ // <-- TODO: probably need to expand this to all blocks
		if(!this.note?.hist.started){
			return true; // skip it all until it's finally started
		}
		
		return false;
	}

	/**
	 * @private
	 */
	list: Block<any>[] = [];

	getChildren(): Block<any>[] {
		return this.list;
	}

	getFirstChild(): Block<any> | undefined {
		return this.list[0];
	}
	getLastChild(): Block<any> | undefined {
		return this.list[this.list.length - 1];
	}

	getNextChild(child: Block<any>): Block<any> | undefined {
		let ind = this.list.indexOf(child);
		let newChild = this.list[ind + 1];
		if (newChild) return newChild;
	}
	getPreviousChild(child: Block<any>): Block<any> | undefined {
		let ind = this.list.indexOf(child);
		let newChild = this.list[ind - 1];
		if (newChild) return newChild;
	}
	getChildIndex(child: Block<any>): number {
		return this.list.indexOf(child);
	}

	removeChild(child: Block<any>): void {
		let ind = this.getChildIndex(child);
		if (ind != -1) {
			this.note?.removeBlock(child);
			this.list.splice(ind, 1);
		}
	}

	addAfter(part: Block<any>|undefined, ...newPart: Block<any>[]) {
		newPart = super.addAfter(part,...newPart);
		
		let ind = part ? this.getChildIndex(part) : -1;
		// if (ind != -1) this.list.splice(ind + 1, 0, ...newPart.filter(v=>this.canAddChild(v)));
		// else this.list.push(...newPart.filter(v=>this.canAddChild(v)));
		if (ind != -1) this.list.splice(ind + 1, 0, ...newPart);
		else this.list.push(...newPart);
		
		this.onPostAdded_after(part,...newPart);

		return newPart;
	}
	addBefore(part: Block<any>|undefined, ...newPart: Block<any>[]) {
		newPart = super.addBefore(part,...newPart);

		let ind = part ? this.getChildIndex(part) : -1;
		// if (ind != -1) this.list.splice(ind, 0, ...newPart.filter(v=>this.canAddChild(v)));
		// else this.list.push(...newPart.filter(v=>this.canAddChild(v)));
		if (ind != -1) this.list.splice(ind, 0, ...newPart);
		else this.list.push(...newPart);

		this.onPostAdded_before(part,...newPart);

		return newPart;
	}

	// 

	onEmptyTextBlockEnter_old(): void {
		this.c.done = true;
		this.c.by = this;

		let b = blockReg.get(this.getId());
		if(!b){
			console.error("nothing in the block reg with this id",this.getId());
			return;
		}

		let curB = cursor.getCurBlock();
		if(!curB) return;

		let ind = curB.getIndex();
		if(ind == undefined) return;

		let blocksAfter = this.getChildren().slice(ind+1);

		let afterList:Block<any>|undefined;

		if(this.parent instanceof Note){
			let b2 = createBlankTextBlock(this.parent);
			this.addAfterThis(b2);
			curB.removeSelf();
			b2.focusFirstPart();
			
			if(blocksAfter.length != 0){
				afterList = new b(b2.parent);
				b2.addAfterThis(afterList);
			}
		}
		else if(this.parent){
			curB.removeSelf();
			let midList = new b(this.parent.parent);
			this.parent.addAfterThis(midList);
			midList.addChild(createBlankTextBlock(midList));
			midList.focusFirstPart();

			if(blocksAfter.length != 0){
				let afterListWrapper = new b(midList.parent);
				midList.addAfterThis(afterListWrapper);
				
				afterList = new b(afterListWrapper);
				afterListWrapper.addChild(afterList);
			}
		}

		if(afterList){
			if(blocksAfter.length != 0) for(const b of blocksAfter){
				b.moveTo(afterList);
			}
			else{
				afterList.addChild(createBlankTextBlock(afterList,"AFTER LIST!"));
			}
		}
	}
}

export async function placeCursorAt(x: number, y: number) {
	let note = cursor.note;
	if (!note) {
		console.warn("can't place cursor, no note");
		return;
	}

	// let tol = cursor.ch*2+2;
	// --- this all is needed for moving up and down properly auto scrolling the page
	let top = note.getScrollTopEdge();
	let bottom = note.getScrollBottomEdge();
	let tol = cursor.ch * 1.5 + 2;
	let dontAutoScroll = false;
	if(cursor._lastPosX == x && cursor._lastPosY == y){
		dontAutoScroll = true;
	}
	cursor._lastPosX = x;
	cursor._lastPosY = y;
	if(dontAutoScroll){
		if (y < top + tol) {
			// console.warn("scrollby [up] - ",cursor.node);
			let amt = y - (top + tol);
			note.scrollBy({
				left: 0,
				top: amt,
				behavior: "instant"
			});
			// await wait(250);
			y -= amt;
			// y = 0;
		}
		else if (y > bottom - tol) {
			let amt = y - (bottom - tol);
			// console.warn("scrollby [down] - ");
			note.scrollBy({
				left: 0,
				top: amt,
				behavior: "instant"
			});
			// await wait(250);
			y -= amt;
			// y += amt;
			// await wait(1500);
		}
	}

	// DEBUG
	// let er = cursor.note?.getEditor().getBoundingClientRect();
	// if(er) useGlobalStore().testPoints.push({
	// 	x:x-er.left,
	// 	y:y-er.top,
	// 	w:10,
	// 	h:10,
	// 	color:"red"
	// });

	// console.log("note...",note.noteId);

	if (document.caretPositionFromPoint) {
		let pos = document.caretPositionFromPoint(x, y);
		// console.log("og pos",pos,x,y); // DEBUG
		let part = note.getPartByNode(pos?.offsetNode);

		// NEW: vvv - to fix clicking on specifically li markers to then select the first span after, but should work for other things outside the margins
		// - this fixes pressing down at the start of a line where there is an indent below, it used to skip the first line in the bullet and go to the next
		if (!part && pos?.offsetNode.nodeType == document.ELEMENT_NODE) {
			let block = note.getBlockByElm(pos.offsetNode as HTMLElement);
			// console.log("og block",block); // DEBUG -- prints the block that you clicked on that isn't a text part

			if(block?.canSelect() && block.canSelectWithClick()){ // <-- custom handling for clicking selectable blocks like images

				return;
			}

			if (block) {
				let rect = block.getElm()?.getBoundingClientRect();
				// console.log(block.getElm());

				if (rect && block instanceof Note) { // <-- fixes issue where clicking above editor always put caret at the beginning, and also fixes issue where clicking/dragging below doc would go all the way back up to the top (only when it's a note though, otherwise it breaks clicking on list markers and moving down into lists)
					// console.log("used rect",x,y,rect.y);
					let oldx = x;
					let oldy = y;
					if (x < rect.x) x = rect.x + 2;
					if (x >= rect.right) x = rect.right - 2;
					if (y < rect.y) y = rect.y + 2;
					if (y >= rect.bottom) y = rect.bottom - 2;
					if (x != oldx || y != oldy) return await placeCursorAt(x, y); // <-- has to have moved at least a little to prevent max call stack exceeded
					// let pos2 = document.caretPositionFromPoint(x,y);
				}
				else {
					// console.log("...used first child",rect);
					let p2 = block.getFirstChild();
					while (p2 && !(p2 instanceof B_TextPart)) p2 = p2.getFirstChild();
					if (p2 && p2 instanceof B_TextPart) {
						// console.log("new p2",p2);
						part = p2;
						let n = p2.getNode();
						// console.log("new node",n);
						if (n) pos = {
							...pos,
							offsetNode: n,
							offset: 0
						};
					}
				}
			}
		}

		// LOGIC FOR CLICKING NON TEXT NODES
		// if (pos?.offsetNode?.nodeType != document.TEXT_NODE) {
		if (!part) { // <-- NOTE: new -- since we want to click display:inline-block TB_Icon2 which is a span, not a node, we want to just check if the part exists or not
			console.warn(pos?.offsetNode,"wasn't a text node",note.noteId);
			return;
			// return {
			// 	getClientRect: ()=>pos?.offsetNode.getBoundingClientRect(),
			// 	offsetNode: pos?.offsetNode,
			// 	offset:0
			// };
		}
		if (pos) {
			let offset = pos.offset;
			let node = pos.offsetNode;

			if (!node) return;
			// if (!note.getPartByNode(node)) return; // <-- helpful? -- prevents clicking things like the test note title that don't actually have parts associated with them // already checking above now

			if (pos.offsetNode.textContent == "" || pos.offsetNode.textContent == zws) {
				// console.log("place cursor at fix for 0");
				offset = 0; // <-- new to fix blank lines carets (needed!)
			}

			if (pos.offsetNode.textContent && pos.offsetNode.textContent[offset - 1] == zws) {
				// console.warn("offset --");
				offset--; // <-- new2
			}

			let pp: CaretPosition = {
				getClientRect: pos.getClientRect,
				offsetNode: pos.offsetNode,
				offset
			};
			return pp;
		}
		return pos;
	}
	else {
		let range = document.caretRangeFromPoint(x, y);
		if (range) {
			// const sel = window.getSelection()!;
			// sel.removeAllRanges();
			// sel.addRange(range);
			let rect = range.getClientRects()[0];
			return <CaretPosition>{
				offset: range.startOffset,
				offsetNode: range.startContainer,
				getClientRect: function () {
					return rect;
				}
			};
		}
	}
}

function measureTextWidth(text: string) {
	const measurer = document.getElementById("measurer")!;
	// el.style = style; // Apply relevant styles: font-family, font-size, weight, etc.
	measurer.textContent = text;
	return measurer.getBoundingClientRect().width;
}

// Part blocks
export abstract class ChildlessBlock extends Block<void> {
	getNextChild(child: void): void | undefined { }
	getPreviousChild(child: void): void | undefined { }
	getFirstChild(): void | undefined { }
	getLastChild(): void | undefined { }
	getChildIndex(child: void): number {
		return -1;
	}

	removeChild(child: void): void { }

	getChildren(): void[] {
		return [];
	}
}
export type SetTextResponse = {
	moveAfter: boolean;
};
export abstract class B_TextPart extends ChildlessBlock {
	constructor(parent: Block<any> | undefined, text: string) {
		super(parent);
		// this.text = text || "\n";
		this.text = text;
		if (!this.note) this.pid = -1;
		else {
			if (this.note.customPID != undefined) {
				this.pid = this.note.customPID;
				this.note.customPID = undefined; // reset it after because it's only used once
			}
			else {
				this.pid = this.note.partI++;
				// console.log("-------SET IN PART MAP",this.note,this.pid,this);
				while (this.note.partMap.has(this.pid)) {
					this.pid = ++this.note.partI;
				}
			}
			this.note.partMap.set(this.pid, this); // temp?
			let existingBlock = this.note.blockMap.get(this.bid);
			// console.trace("test...",this.bid,this.pid,this.getSpan(),this); // DEBUG
			if(!existingBlock || existingBlock.bid != this.bid){
				// alert("detected TB_Text's bid wasn't in blockMap");
				console.warn("detected TB_Text's bid wasn't in blockMap",this.bid,this.pid,this.note.blockMap.get(this.bid)); // <-- this hopefully shouldn't occur anymore after fixing it in the moveTo() function
				// this.note.blockMap.set(this.bid,this);
			}
		}
	}

	// async serializeBase(c: SerializeContext): Promise<PartCommonSerializedData> {
	// 	let base:PartCommonSerializedData = {
	// 		_p:this.getId(), // type
	// 		// any other properties that are unique to blocks like date modified
	// 		d:await this.serialize(c), // custom data that is unique to this type

	// 		_ref:this.getSpan()
	// 	};
	// 	c.base = base;
	// 	return base;
	// }

	getBlock():B_Text|undefined {
		if (this instanceof B_TextPart) return this.parent as B_Text|undefined;
		return this;
	}

	isEmptyAndRemovable(): boolean {
		if(!this.isEmpty()) return false;
		if((this.parent?.getChildrenLength() ?? 0) <= 1) return false;
		return true;
	}

	async serializeBase(c: SerializeContext) {
		let base: PartCommonSerializedData = {
			_p: this.getId(), // type
			// any other properties that are unique to blocks like date modified
			d: await this.serialize(c), // custom data that is unique to this type
		};
		if (JSON.stringify(base.d) == "{}") delete base.d; // some space opti
		return base;
	}

	async serialize(c: SerializeContext):Promise<Record<string,any>>{
		let o = await super.serialize(c);
		return {
			...o,
			// t:this._text.replace(/\u200B/g,""), // hmm should this be _text or text?
			t: this._text, // hmm should this be _text or text?
		};
	}

	async parse(parent: Block<any>, c: ParseContext, data: any) {
		if (!await super.parse(parent, c, data)) return false;

		// if(this.bid == 3) console.log("set text...",data); // DEBUG
		this._text = data.t;
		// this.setText(data.t);

		return true;
	}

	_text = "part...";
	get text() {
		// format text
		// let s = this._text;
		// s = s.replace(/\s/g,"•");
		// s = s.replace(/\s/g,"\n");
		// return s;

		return this._text;
	}
	private set text(v: string) {
		// let before = this._text;
		// console.log(this.span,"len",v.length,dontRemoveZWS);
		let old = this._text;
		this._text = v;

		// if (!this.span) {
		// 	return;
		// }

		//

		if (!dontRemoveZWS) {
			if (v != zws) {
				v = v.replace(/\u200B/g, '');
				this._text = v;
			}
		}

		// v = v.replace(/\u200B/g,"").replace(/\n([^\u200B])/g,"\n\u200B$1");
		v = v.replace(/\u200B/g, "").replace(/\n/g, "\n\u200B"); // <-- real one
		// v = v.replace(/\n([^=])/g,"\n=$1");

		// if (!dontRemoveZWS) { // <-- why when dont keep? -- uhhh ok we need this or else TB_Icon2 isn't backspacable when it's at the start of a line, maybe just throwing isEditable() here fixes it?
		// if (!dontRemoveZWS || !this.isEditable()) { // <-- why when dont keep? -- uhhh ok we need this or else TB_Icon2 isn't backspacable when it's at the start of a line, maybe just throwing isEditable() here fixes it?
		// if ((!dontRemoveZWS && !this.isEditable()) || this.isEditable()) { // <-- why when dont keep? -- uhhh ok we need this or else TB_Icon2 isn't backspacable when it's at the start of a line, maybe just throwing isEditable() here fixes it?
		// UPDATE: this wasn't actually the problem with the non backspacable TB_Icon2, so the if check is disabled again here
		// 		NOTE: not having the if check here is needed to make selecting multiple blank lines and then pressing backspace properly align the caret and deleting correctly afterwards
		if (v == "") v = zws;
		// }

		if (v.startsWith("\n")) v = zws + v; // if it starts with a new line character then we need a zws for that first blank line

		// ends with zws...
		// if (v.endsWith(zws) && this.getNext()){
		if (v != zws && v.endsWith(zws) && this.getNext()) {
			console.log("...remove last zws...");
			v = v.substring(0, v.length - 1); // <-- dont want to when its ONLY zws, want to keep that
		}

		// console.log("END: len",v.length);

		// TESTING shortcuts [0]

		// 

		this._text = v;

		if(old != v){
			// if(this.exists()) this.getActiveHA()?.addChangeSync("modify",this);
			if(this.exists()) this.addModifyChangeSync();
			else{
				console.warn("...............doesn't exist");
			}
		}

		// console.log("---SET V",v,v.length);
		if(this.span) this.span.textContent = v; // old? // could possibly lower performance but it fixes issues like when modifying the table cells when they get generated
	}
	get len() {
		if (this.isEmpty()) return 0;
		return this.text.length;
	}
	get fLen() {
		return this.text.length;
	}
	pid = -1;

	isEmpty() {
		return this.text == "" || this.text == zws;
	}

	setText(text: string, keep = false) {
		if ((text == "" || text == zws) && !keep) {
			// delete this...

			// let parent = this.parent as B_Text;
			// let ind = parent.getChildIndex(this);
			// if(ind != -1) parent.parts.splice(ind,1);

			// this.parent?.removeChild(this);
			this.removeSelf();
			// console.error("...remove this:", this.pid,this.bid); // DEBUG important debug statement

			return;
		}

		// 
		let before = this._text;
		let res: SetTextResponse = {
			moveAfter: true
		};

		// TESTING shortcuts [1]
		// if(before == "-" && v == "- "){
		let v = text;
		let tableM = v.match(/^\/tab(?<w>\d+)x(?<h>\d+)\s$/);
		if (tableM) { // tables
			let b = this.getBlock();
			if (b && b.parent) {
				let ind = b.parent?.getChildIndex(b) ?? -1;

				cursor.startHA("add-table");
				// this.removeSelf();
				// this.parent?.removeSelf(); // remove the original line
				
				let w = +(tableM.groups?.w ?? 2);
				let h = +(tableM.groups?.h ?? 2);

				let t = new B_Table(b.parent, w, h);
				t.setupRowsCols();
				// b.addAfterThis(t);

				b.parent.addChildAtIndex(ind == -1 ? -1 : ind-1,t);
				t.focusFirstPart(true);
				this.removeSelf(); // <-- well maybe this is better, also causes the parent not to get removed before having the chance to add the table -- this caused problems in the past but those seem to be fixed now

				// wait(0).then(() => {
					t.focusFirstPart();
					// (t.cells[0][0].list[0] as B_Text).focusStart();
				// });

			}
		}
		// if (v.match(/^\/image_old\s$/)) {
		// 	let b = this.getBlock();
		// 	if (b) {
		// 		v = zws; // clear string
		// 		cursor.startHA("add-image");
		// 		let testImage = reactive(new B_Image(b.parent));
		// 		testImage.initCaption();
		// 		b?.addAfterThis(testImage);
		// 		testImage.getCaption()?.focusFirstPart();
		// 		// wait(1).then(() => {
		// 		// 	// cursor.gotoPart(this, 0);
					
		// 		// });

		// 		let n = this.note;

		// 		this.parent?.removeSelf(); // <-- remove the original line

		// 		// 

		// 		let f = async ()=>{
		// 			// await wait(500);
		// 			// console.log("open dd",n,n?.ws);
		// 			if(!n || !n.ws) return;
		// 			let imgPath = joinPath(n.getFilePath(),"images");
		// 			let items = await n.ws.readdir(imgPath);

		// 			// console.log("...opening dd");
					
		// 			let gs = useGlobalStore();
		// 			// gs.contextMenu = {
		// 			// 	// x:gs.mx,
		// 			// 	// y:gs.my,
		// 			// 	x:cursor.cx,
		// 			// 	y:cursor.cy,
		// 			// 	list:[
		// 			// 		{
		// 			// 			label:"hi there!",
		// 			// 			icon:"camera",
		// 			// 			onclick:(item, ctx)=>{
		// 			// 				testImage.url = "asd";
		// 			// 			},
		// 			// 		}
		// 			// 	]
		// 			// };
		// 			gs.contextMenu = {
		// 				x:cursor.cx,
		// 				y:cursor.cy,
		// 				list:()=>items.map(v=>{
		// 					if(v.type == "folder") return;
		// 					let data = getIconData(v.name);
		// 					return <DropdownItem>{
		// 						icon:data.icon,
		// 						label:v.name,
		// 						onclick:(item,ctx)=>{
		// 							testImage.url = joinPath(imgPath,v.name);
		// 							console.log("...set path to...",testImage.url);
		// 							testImage.addModifyChangeSync();
		// 						}
		// 					};
		// 				}).filter(v=>v != undefined)
		// 			};
		// 		};
		// 		f();
		// 	}
		// }
		// let videoM = v.match(/^\/video_(?<id>\S+)\s$/);
		// let videoM = v.match(/^\/video_\S+\?v=(?<id>\S{11})\&\S*\s$/);
		let ytVideoM = v.match(/^\/yt_(?<id>\S{11})\s$/);
		if(ytVideoM){
			let id = ytVideoM.groups?.id;
			if(id) cursor.addYouTubeVideo(id);
		}
		// if(v.match(/^\*\s$/)){
		// 	let b = this.getBlock();
		// 	if(b){
		// 		cursor.startHA("add-custom");
		// 		let b2 = new B_Li(b.parent);
		// 		b.addAfterThis(b2);
		// 		b2.addChild(createBlankTextBlock(b2,"hello"));

		// 		b.removeSelf();

		// 		b2.focusFirstPart();
		// 	}
		// }
		if(v.match(/^---$/)){
			let b = this.getBlock();
			if(b){
				// this._text = v;
				// console.log("VVVVV",v);
				// cursor.startHA("type");

				cursor.startHA("add-custom");
				b.addBeforeThis(new B_HR(b.parent));
				
				v = zws;
				// this.setText(zws);
				this.focus();
			}
		}
		if(v.match(/^\#+\s$/)){
			const level = v.length-1;
			let b = this.getBlock();
			if(b){
				cursor.startHA("add-custom");
				let b2 = new B_Header(b.parent,level);
				b2.addChild(new TB_Text(b2,zws));
				b.addAfterThis(b2);
				b2.focusFirstPart(true); // <-- to make sure part is defined and set correctly

				this.removeSelf();

				b2.focusFirstPart(); // <-- to actually update it on time
			}
		}
		if(v.match(/^\>\s$/)){
			let b = this.getBlock();
			if(b){
				cursor.startHA("add-custom");
				let t = new B_Toggle(b.parent);
				b.addAfterThis(t);
				t.addChild(createBlankTextBlock(t));
				t.focusFirstPart(true);

				this.removeSelf();

				t.focusFirstPart();
			}
		}
		if (v.match(/^\/image\s$/)) {
			let b = this.getBlock();
			if (b) {
				// v = zws; // clear string
				let n = this.note;

				// 

				let f = async ()=>{
					if(!n || !n.ws) return;
					let imgPath = joinPath(n.getFilePath(),"images");
					let items = await n.ws.readdir(imgPath);
					
					let gs = useGlobalStore();
					gs.contextMenu = {
						x:cursor.cx,
						y:cursor.cy,
						list:()=>items.map(v=>{
							if(v.type == "folder") return;
							let data = getIconData(v.name);
							return <DropdownItem<any>>{
								icon:data.icon,
								label:v.name,
								onclick:async (item,ctx)=>{
									let ind = b.parent?.getChildIndex(b) ?? -1;
									
									// cursor.startHA("remove-shorthand");
									cursor.startHA("add-image");
									// this.parent!.dontCallRemoveSelf = true;
									// this.removeSelf(); // <-- only this one works for now for some reason -- update: either one now works
									// this.parent!.dontCallRemoveSelf = false;
									// b.removeSelf();

									// await wait(500); // <-- not sure how necessary this is
									
									// cursor.startHA("add-image");
									let testImage = reactive(new B_Image(b.parent));
									testImage.initCaption();
									// b?.addAfterThis(testImage);
									console.warn("INDEX",ind,b);

									b.parent?.addChildAtIndex(ind == -1 ? -1 : ind-1,testImage);
									testImage.focusFirstPart(true);
									this.removeSelf();
									
									testImage.focusFirstPart();
									
									testImage.url = joinPath(imgPath,v.name);
									console.log("...set path to...",testImage.url);
									testImage.addModifyChangeSync();

									// cursor.startHA("remove-shorthand");
									// this.removeSelf(); // <-- only this one works for now for some reason
									// this.parent?.removeSelf(); // <-- remove the original line (doesn't work for undo/redo at the moment and the text is always blank)
								}
							};
						}).filter(v=>v != undefined)
					};
				};
				f();
			}
		}
		// if(before.match(/^1\.\S?/) && v.match(/^1\.\s\S?/)){
		// if(v.match(/^1\.\s$/)){ // <-- it's just too buggy to use B_List, too many cases
		// 	let b = this.getBlock();
		// 	if(b){
		// 		cursor.startHA("add-custom");
		// 		let b2 = new B_List(b.parent,"ordered");
		// 		b.addAfterThis(b2);
		// 		b2.addChild(createBlankTextBlock(b2));

		// 		// this.setText(this.text.substring(3)); // cut off "1. "

		// 		// setTimeout(()=>{
		// 			// let children = b.getChildren();
		// 			// for(const c of [...children]){
		// 			// 	c.parent = b2;
		// 			// 	c.moveTo(b2);
		// 			// }

		// 			// b.removeSelf();
		// 			this.removeSelf();

		// 			b2.focusFirstPart();
		// 		// },200);
		// 	}
		// }
		// if (before.match(/^\+\S*/) && v.match(/^\+\s\S*/)) { // DEBUG
		// 	let b = this.getBlock();
		// 	if (b) {
		// 		cursor.startHA("add-custom");
		// 		let b2 = new B_Checklist(b.parent);
		// 		b.addAfterThis(b2);
		// 		b2.addChild(createBlankTextBlock(b2,"hello"));

		// 		b.removeSelf();

		// 		b2.focusFirstPart();

		// 		// this.setText(this.text.substring(3)); // cut off "1. "
		// 	}
		// }
		// if(before.match(/^\+.\S?/) && v.match(/^\+\.\s\S?/)){
		if(before.match(/^\+\S?/) && v.match(/^\+\s\S?/)){
			// let b = this.getBlock();
			let b = this.parent;
			if (b) {
				b.indentData.type = IndentType.checklist;
				b.indentBy(1);
				v = v.substring(3);
				res.moveAfter = false;
				wait(0).then(() => {
					cursor.gotoPart(this, 0);
				});
			}
		}
		if(before.match(/^1\.\S?/) && v.match(/^1\.\s\S?/)){
			// let b = this.getBlock();
			let b = this.parent;
			if (b) {
				b.indentData.type = IndentType.number;
				b.indentBy(1);
				v = v.substring(3);
				res.moveAfter = false;
				wait(0).then(() => {
					cursor.gotoPart(this, 0);
				});
			}
		}
		if (before.match(/^\-\S*/) && v.match(/^\-\s\S*/)) {
			// let b = this.getBlock();
			let b = this.parent;
			if (b) {
				b.indentData.type = IndentType.bullet;
				b.indentBy(1);
				// v = zws;
				v = v.substring(2);
				res.moveAfter = false;
				wait(0).then(() => {
					cursor.gotoPart(this, 0);
				});
			}

			// v = "123";
			// console.log("add... [1]");
			// if(this.parent){
			// 	// let list = new B_List(this.parent.parent,"unordered");
			// 	let list = new B_List(this.parent.parent,"unordered");
			// 	console.log("add... [2]",list);
			// 	let txt = createBlankTextBlock(list);
			// 	list.list.push(txt);
			// 	// this.parent.addAfterThis(list);
			// 	// this.parent.parent?.addAfter(this.parent,list);
			// 	this.parent.addAfterThis(list);

			// 	// remove where you wrote the "- "
			// 	this.parent.removeSelf();

			// 	wait(1).then(()=>{
			// 		cursor.gotoPart(txt.parts[0] as B_TextPart,0);
			// 	});
			// }
		}
		text = v;

		// 

		this.text = text;

		return res;
	}

	getNode() {
		let node = this.span?.childNodes[0];
		if (!node) {
			return; // <-- no sure if this is needed anymore -- fixes issues where going to a part without waiting caused it to get stuck
			// console.warn("I don't have a node! making a new temp one real quick...");
			// // node = document.createTextNode("");
			// // node = document.createTextNode(zws+"a");
			// node = document.createTextNode(zws);
			// // if(!this.span){
			// 	// this.span = document.createElement("span");
			// // }
			// this.span?.append(node);

			// // this._text = zws+"a";
			// this._text = zws;
		}
		return node;
	}
	getCaretPos() {

	}

	// comp = markRaw(TextPart);
	inst?: Raw<ComponentInternalInstance>;
	// _span?: HTMLSpanElement;
	// _span?: HTMLElement;
	get span(){
		// let v = this._span ?? this.getSpan() ?? undefined;
		// this._span = v;
		// return v;
		return this.getSpan()?.children[0] as HTMLElement|undefined;
	}
	// set span(v:HTMLElement){
	// 	this._span = v;
	// }

	with(f: (t: this) => void) {
		f(this);
		return this;
	}

	abstract cloneWithText(newText: string): B_TextPart | undefined;

	// utility
	getFirstPos() {
		if (!this.getNode()) return;
		return {
			rect: getPos(this.getNode()!, 0),
			node: this.getNode(),
			offset: 0,
		};
	}
	getLastPos() {
		if (!this.getNode()) return;
		return {
			rect: getPos(this.getNode()!, this.len),
			node: this.getNode(),
			offset: this.len,
		};
	}
	getPos(offset: number) {
		if (!this.getNode()) return;
		return getPos(this.getNode()!, offset);
	}

	isCoalescable() {
		return true;
	}
	abstract canCoalesceWith(other: B_TextPart): boolean;

	isEditable() {
		return true;
	}
	isFormattable() {
		return true;
	}

	onRemoveSelf(): void {
		super.onRemoveSelf();
		// this.span = undefined;
		this.note?.partMap.delete(this.pid);
		// return false;
		// return true;
		// this.note?.removeBlock(this); // <-- NOTE: is this really needed? how did it work all this time and then suddenly stop working?
		// console.warn("...removed text:",this.text.substring(0,30)); // -- DEBUG
	}

	backspace(i: number, isDelete = false, checkForSel = true): boolean {
		return false;
	}
	onBackspaceInto(from: Block<any>): boolean | void {
		console.log(":: backspaced into me!", this.text.substring(0, 30), "...from...", (from as any)?.text);
	}

	getChildren(): void[] {
		return [];
	}

	async focus(i = 0, noDelay = false) {
		if (!noDelay) await wait(0);
		cursor.gotoPart(this, i);
	}

	splitSelfAt(i: number): B_TextPart | void {

	}
	getRightChain(ar: B_TextPart[] = [], includeSelf = false) {
		if (includeSelf) ar.push(this);
		let spot = this as B_TextPart;
		while (true) {
			let next = spot.getNext() as B_TextPart;
			// console.log("next",next);
			if (!next) break;
			if (ar.includes(next)) break;
			ar.push(next);
			spot = next;
		}
		return ar;
	}
	getRightText() {

	}

	getSpan() {
		return this.note?.editor?.querySelector(`.part[pid="${this.pid}"]`) as HTMLElement | undefined;
	}

	partExists() {
		return this.note?.partMap.has(this.pid);
	}
}
export function createText(parent: BlockParent | undefined, text: string | undefined) {
	if (!parent) return;
	if (!text) return;
	if (text == "") return;

	return new TB_Text(parent, text);
}
export function createBlankTextBlock(parent: Block<any>, text = zws) {
	let t = new B_Text(parent, false);
	// t.parts.push(new TB_Text(t, text));
	t.addChild(new TB_Text(t, text));
	return t;
}
export class TB_Text extends B_TextPart {
	constructor(parent: BlockParent, text: string | undefined) {
		if (text == undefined) text = zws;
		super(parent, text);
	}
	getId(): string {
		return "txt";
	}

	static serializeKeyMap:Record<keyof typeof TB_Text.FORMAT,keyof typeof TB_Text.DATA> = {
		color:"c",
		bg:"bg",
		bold:"b",
		italic:"i",
		underline:"u",
		highlight:"h",
		strikethrough:"st",
		wavyUnderlineTest:"wavy",
		size:"si"
	};

	async serialize(c: SerializeContext){
		let o = await super.serialize(c);

		let f = this.format;
		
		for(const p in f){
			const k = p as keyof typeof this.format;
			let oKey = TB_Text.serializeKeyMap[k];
			let v = f[k];
			if(!v) continue;
			o[oKey] = v;
		}

		// if (this.color != "#fff") o.c = this.color;
		// if (this.bold) o.b = this.bold;
		// if (this.italic) o.i = this.italic;
		// if (this.underline) o.u = this.underline;
		// if (this.highlight) o.h = this.highlight;
		// if (this.extras.wavyUnderlineTest) o.ex = { wavy: this.extras.wavyUnderlineTest };

		return o;
		/*{
			// ...o,
			c:this.color != 'fff' ? this.color : this.underline,
			b:this.bold ? this.bold : undefined,
			i:this.italic ? this.italic : undefined,
			u:this.underline ? this.underline : undefined,
			h:this.highlight ? this.highlight : undefined,
			ex:{
				wavy:this.extras.wavyUnderlineTest
			}
		};*/
	}
	async parse(parent: Block<any>, c: ParseContext, data: typeof TB_Text.DATA) {
		if (!await super.parse(parent, c, data)) return false;

		// this._text = data.t;
		let f = this.format;
		let def = this.getDefaultFormat();
		
		for(const p in f){
			const k = p as keyof typeof f;
			let oKey = TB_Text.serializeKeyMap[k];
			f[k] = (data[oKey] ?? def[k]) as never;
		}

		// this.color = data.c ?? "#fff";
		// this.bold = data.b ?? false;
		// this.italic = data.i ?? false;
		// this.underline = data.u ?? false;
		// this.highlight = data.h ?? false;
		// this.extras.wavyUnderlineTest = data.ex?.wavy ?? false;

		return true;
	}
	// parse(): this {
	// 	let p = new TB_Text();

	// }


	// color = "#fff";
	// bold = false;
	// italic = false;
	// underline = false;
	// highlight = false;
	// strikethrough = false;

	// extras = {
	// 	wavyUnderlineTest: false,
	// };

	static FORMAT:{
		color:string;
		bg?:string;

		bold:boolean;
		italic:boolean;
		underline:boolean;
		highlight:boolean;
		strikethrough:boolean;
		// extras:{
			wavyUnderlineTest:boolean;
		// }

		size?:number;
	};
	static DATA:{
		c?:string;
		bg?:string;
		b?:boolean;
		i?:boolean;
		u?:boolean;
		h?:boolean;
		st?:boolean;
		wavy?:boolean;
		si?:number; // size
	};
	getDefaultFormat():typeof TB_Text.FORMAT{
		return {
			color:"#000",
			bg:undefined,
			bold:false,
			italic:false,
			underline:false,
			highlight:false,
			strikethrough:false,
			// extras:{
				wavyUnderlineTest:false,
			// }
			size:undefined,
		}
	}
	format:typeof TB_Text.FORMAT = this.getDefaultFormat();
	clearFormatting(){
		this.format = this.getDefaultFormat();
	}

	comp: Raw<Component> = markRaw(TextPart);

	cloneFormattingFrom(newPart: TB_Text) {
		// this.color = newPart.color;
		// this.bold = newPart.bold;
		// this.italic = newPart.italic;
		// this.underline = newPart.underline;
		// this.highlight = newPart.highlight;
		// this.strikethrough = newPart.strikethrough;
		// this.extras.wavyUnderlineTest = newPart.extras.wavyUnderlineTest;
		for(const p in newPart.format){
			let k = p as keyof typeof newPart.format;
			this.format[k] = newPart.format[k] as never; // <-- huh xD
		}
		return this;
	}
	cloneWithText(newText: string) {
		if (!newText) return;
		let p = new TB_Text(this.parent, newText);
		p.cloneFormattingFrom(this);
		return p;
	}

	canCoalesceWith(other: B_TextPart): boolean {
		if (!other.isCoalescable()) return false;
		if (!(other instanceof TB_Text)) return false;

		// let def = this.getDefaultFormat();

		for(const p in this.format){
			let k = p as never;
			if(this.format[k] != other.format[k]) return false;
		}
		
		// if (this.color != other.color) return false;
		// if (this.bold != other.bold) return false;
		// if (this.italic != other.italic) return false;
		// if (this.underline != other.underline) return false;
		// if (this.highlight != other.highlight) return false;
		// if (this.extras.wavyUnderlineTest != other.extras.wavyUnderlineTest) return false;

		// must have exact same formatting but don't have to have the same text
		return true;
	}

	backspace(i: number, isDelete2 = false, checkForSel = true): boolean {
		if (checkForSel) {
			if (cursor.tmpSel?.enabled) {
				cursor.backspaceSel();
				return false;
			}
		}

		// 

		let isDelete = false;
		// if(this.text[i] == zws && i > 0){
		// 	console.log("FIX???");
		// 	// this.backspace(i-1);
		// 	// i--;
		// }
		let last0 = this.getPrevious();

		// console.log(last0,i); // -- DEBUG

		// mainly for TB_Icon here (non TB_Text)
		if (i == 0 && last0) {
			console.log(1);
			let res = last0.onBackspaceInto(this); // last0 will be a B_TextPart of some kind
			console.log("res", res);
			if (res === true) {
				wait(0).then(() => {
					cursor.moveToCursor();
				});
				return true; // consumed
			}
		}

		if (i == 0 && !last0) {
			// console.log("...backspace into...",this.parent?.indent); // -- DEBUG

			if (!isDelete2) { // only reduce indent if it was actually backspace pressed
				if (this.parent) if (this.parent.indent > 0) {
					this.parent.indentBy(-1);
					return true;
				}
			}

			// console.log(this.parent);
			let prev = this.getPrevious();
			// console.log(2,prev);

			// let back = cursor.findNextPart(-1,v=>v instanceof B_TextPart,this);
			let part = cursor.part as B_TextPart;
			let si = cursor.si;
			let back = cursor.findNextPart(-1, undefined, this); // <-- maybe this isn't right
			// // let back = cursor.findNextPart(1,undefined,this);
			// let back = this;
			// cursor.gotoPart(part as B_TextPart,si);
			// console.log(3,back);
			if (!back) {
				console.warn("...nothing before, ret false");
				// revert to previous loc if findNextPart screwed it up
				cursor.gotoPart(part, si); // fixes pressing backspace at beginning of doc so it doesn't do anything at all

				// 
				return false; // can't backspace if nothing before it
			}
			// console.log(4);
			if (back?.parent) {
				// console.log(5);
				let res = this.parent?.onBackspaceFirst(back.parent);
				let spot = this.parent?.parent as Block<any>;
				while (spot && !res) {
					res = spot.onBackspaceFirst(back.parent); // <-- maybe? this is the propagate up
					spot = spot.parent as Block<any>;
				}
				if (!res) back?.parent?.onBackspaceInto(this);
			}
			// console.warn("BACK",back?.parent);

			// prev?.onBackspaceInto(this);
			// return false; // hmm, true or false here?

			// needs to delete itself if nothing is in here...

			if (this.isEmpty() && this.parent) {
				// console.log("backspace empty --> delete");
				// if(this.parent){
				// this.parent.removeChild(this);
				// this.parent.onChildWasRemoved(this);
				// console.log("on child was removed",this);
				// if(this.getChildrenLength() == 0){
				// 	this.removeSelf();
				// }
				// this.parent.removeSelf();
				// }

				this.removeSelf();
				// this.parent.removeChild(this);
				// this.parent.onChildWasRemoved(this);
			}

			// 

			this.note?.applyAction("backspace [1]");

			if (!prev) return false;
			else {

				return true;
			}
		}

		// VVV - is this needed? it's been uncommented but never used
		// let test = (v:Block<any>)=>{
		// 	if(!(v instanceof TB_Text)) return false; // needs to be text
		// 	if(v.parent != this.parent) return false; // needs to be in the same block (maybe?)

		// 	return true;
		// };

		// let next = cursor.findNextPart(1,test,this);
		// let prev = cursor.findNextPart(-1,test,this);
		// let next = undefined as Block<any>|undefined;
		// let prev = undefined as Block<any>|undefined;

		let amt = 1;

		if (!isDelete) {
			let moveLeft = true;

			let codePoint = this.text?.charCodeAt(i - 1);
			if (codePoint != null) {
				if (isHighSurrogate(codePoint)) {
					console.log("AT EMOJI START [1]");
					// return cursor.part.backspace(cursor.si+1);
				}
				else if (isLowSurrogate(codePoint)) {
					console.log("AT EMOJI END [1]");
					// moveLeft = false;
					amt++;
				}
			}

			if (moveLeft) cursor.moveBy(-1, true, true); // NOT SURE IF THIS SHOULD SAY HERE??
		}

		// let p = this;
		// if(this != cursor.part){
		// 	console.log(":: PART changed??",toRaw(this),toRaw(cursor.part));
		// }
		let p = cursor.part;
		if (!p || !(p instanceof B_TextPart)) {
			console.warn("while backspacing we lost what part we're working with", p);
			return false;
		}
		if (p != this) {
			// i = cursor.si + 1 // this should be the end of where the cursor just was put after moving;
			i = p.len;
		}

		// let keep = (p.text != "" || !p.getPrevious()); // only keep if it's not empty or if there isn't anything before it (the last node to keep)
		let keep = (!p.getPrevious() && !p.getNext()); // only keep if it's not empty or if there isn't anything before it (the last node to keep)
		// console.warn("KEEP: ",keep,`[${p.text}]`);

		// console.log("BACKSPACE:",`[${p.text}]`,`[${p.text.substring(0,i-1) + p.text.substring(i)}]`);

		let last = p.getPrevious();
		let next = p.getNext();

		let takeOut = p.text.substring(i - amt, i);

		let newText = p.text.substring(0, i - amt) + p.text.substring(i);

		let replacementPart: B_TextPart | undefined = undefined;
		let replacementI = 0;
		if (!p.isEditable() && keep && newText == "") { // <-- fixes deleting TB_Icon2 on start of line to actually be deletable when there isn't any text after it
			keep = false;
			let empty = new TB_Text(p.parent, zws);
			p.addAfterThis(empty);
			replacementPart = empty;
		}

		p.setText(
			newText,
			keep
		);

		// console.log("test",p.getSpan(),newText.length,newText == zws,keep);
		if (!keep && (newText == "" || newText == zws)) {
			if (replacementPart) {
				replacementPart.focus(replacementI);
			}
			// go to prev
			else if (last && last instanceof TB_Text) {
				wait(0).then(() => {
					cursor.gotoPart(last, !isDelete ? last.len : 0);
					console.warn("going to last.... bc there was a deletion! [1]");
				});
			}
			else if (next && next instanceof TB_Text) {
				// await wait(0);
				wait(0).then(() => {
					cursor.gotoPart(next, !isDelete ? 0 : next.len);
					console.warn("going to last.... bc there was a deletion! [2]");
				});
			}
		}

		wait(0).then(() => {
			if (cursor.part instanceof B_TextPart) {
				if (TMPDEBUG) cursor.node = cursor.part.getNode();
				cursor.moveToCursor();
			}
		});

		// NEW -- fixes having shift+enter new line then blank line, backspacing from blank line into shift+enter blank line puts the cursor on the right side of the zws, this will make both get deleted
		if (takeOut == zws) return this.backspace(i - 1);

		// wait(0).then(()=>{
		// if(!this.span){
		// 	// was fully deleted

		// 	if(prev && prev instanceof TB_Text){
		// 		cursor.gotoPart(prev,prev.text.length);
		// 	}
		// 	else if(next && next instanceof TB_Text){
		// 		cursor.gotoPart(next,0);
		// 	}
		// 	else{
		// 		console.error("no where else to go agh!!!",prev,next);
		// 	}
		// }
		// else{
		// 	cursor.gotoPart(this,i-1);
		// 	// cursor.moveBy(-1,true,true);
		// }
		// });

		// vvv - BUGGY - works fine in most cases but when on it's own blank line with an emoji it doesn't work right
		// if(cursor.part instanceof B_TextPart){
		// 	let codePoint = cursor.part?.text?.charCodeAt(cursor.si);
		// 	if(codePoint != null){
		// 		if(isHighSurrogate(codePoint)){
		// 			console.log("AT EMOJI START [1]");
		// 			let res = cursor.part.backspace(cursor.si+1);
		// 			cursor.moveBy(1,true,true);
		// 			return res;
		// 		}
		// 		else if(isLowSurrogate(codePoint)){
		// 			console.log("AT EMOJI END [1]");
		// 			// if(amt > 0) this.moveBy(1);
		// 			// else if(amt < 0) this.moveBy(-1);
		// 			// cursor.moveBy(-1);
		// 		}
		// 	}
		// }

		this.note?.applyAction("backspace [2]");

		return true;
	}

	splitSelfAt(i: number) {
		if (!this.parent) return;
		if (this.isEmpty() || i <= 0 || i >= this.len) return; // no split needed

		let text1 = this.text.substring(0, i);
		let text2 = this.text.substring(i);
		// let p = new TB_Text(this.parent,text2);
		let p = this.cloneWithText(text2);
		if (p) this.addAfterThis(p);
		this.setText(text1);

		// console.log(":: self split and created new part",i,this,p);

		if (!p) return;
		// return shallowReactive(p);
		return p;
	}
}

export class TB_Icon2 extends TB_Text {
	constructor(parent: BlockParent, src="/logo_vite.svg") {
		// let sym = "🎀";
		// let sym = "\u25A0";
		let sym = " ";
		// let sym = Math.floor(Math.random()*10).toString();
		// super(parent,note.blockI.toString());
		super(parent, sym);
		this.sym = sym;

		this.data.src = src;
	}
	// getNode(): ChildNode {
	// 	return this.getElm();
	// }

	data = {
		src:"/logo_vite.svg"
	};

	async serialize(c: SerializeContext):Promise<Record<string,any>>{
		let o = await super.serialize(c);
		return {
			...o,
			...this.data
			// which icon is it??? -- the icon id which doesn't exist quite yet
		};
	}

	async parse(parent: Block<any>, c: ParseContext, data: typeof TB_Text.DATA & typeof this['data']) {
		if (!await super.parse(parent, c, data)) return false;
		this.data.src = data.src;
		return true;
	}

	getId(): string {
		return "icon2";
	}

	sym = "_";

	comp = markRaw(CTB_Icon2);

	setText(text: string, keep?: boolean): SetTextResponse {
		let res: SetTextResponse = {
			moveAfter: true
		};
		if ((text == "" || text == zws) && !keep) {
			// delete this...
			this.removeSelf();
			return res;
		}
		this._text = this.sym;
		return res;
	}

	splitSelfAt(i: number): TB_Text | undefined {
		return undefined;
	}

	isCoalescable(): boolean {
		return false;
	}

	canCoalesceWith(other: B_TextPart): boolean {
		return false;
	}

	isEditable(): boolean {
		return false;
	}

	cloneWithText(newText: string): TB_Text | undefined {
		let p = new TB_Icon2(this.parent);
		p.cloneFormattingFrom(this);
		return p;
	}
}

export class TB_Link extends TB_Text{
	getId(): string {
		return "link";
	}
	
	comp = markRaw(CTB_Link);

	cloneWithText(newText: string){
		return new TB_Link(this.parent,newText);
	}

	canCoalesceWith(other: B_TextPart): boolean {
		return false;
	}

	isCoalescable(): boolean {
		return false;
	}
}

export class TB_Icon extends B_TextPart {
	constructor(parent: BlockParent) {
		super(parent, "");
	}
	getId(): string {
		return "icon";
	}

	comp = markRaw(V_TB_Icon);

	cloneWithText(newText: string) {
		let p = new TB_Icon(this.parent);
		return p;
	}

	canCoalesceWith(other: B_TextPart): boolean {
		return false;
	}

	onBackspaceInto(from: Block<any>): boolean | void {
		this.removeSelf();
		return true;
	}

	// even though the icon's text is empty, we don't want to delete it
	isEmpty(): boolean {
		return false;
	}

	getInlineRects(): Rect[] {
		let r = this.getSpan()?.getBoundingClientRect();
		if (r) return [{
			x: r.x,
			y: r.y,
			w: r.width,
			h: r.height
		}];
		else return [];
	}
}

// Container blocks
// export class B_Text extends Block<Block<any>>{
export class B_Text extends Block<B_TextPart> {
	constructor(parent: Block<any> | undefined, defaultParts = false) {
		super(parent);
		if (defaultParts) this.parts = [
			new TB_Text(this, "part 1..."),
			new TB_Text(this, `part ${Math.ceil(Math.random() * 20)}...`).with(t => {
				t.format.underline = true;
			}),
			new TB_Text(this, "part 3... and this is some more text in order to make the sentence longer to test for wrapping!").with(t => {
				// t.color = "#5a5"
				t.format.color = "#2a2"
			}),
		];
	}
	getId(): string {
		return "txb";
	}

	canAddChild(c: Block<any>): boolean {
		return c instanceof B_TextPart;
	}

	async serialize(c: SerializeContext) {
		let o = await super.serialize(c);
		return {
			...o
		};
	}

	async focusStart(noDelay = false) {
		if (!noDelay) await wait(0);
		cursor.gotoPart(this.parts[0] as B_TextPart, 0);
	}

	isReplaceable(): boolean {
		if(this.parts.length > 1) return false;
		let first = this.parts[0];
		if(first?.text != zws && first.text != "") return false;
		return true;
	}

	// parts:Block<any>[] = [];
	/**
	 * @private
	 */
	parts: B_TextPart[] = [];

	getChildren() {
		return this.parts;
	}

	init() {

	}
	comp = markRaw(TextBlock);

	getNextChild(child: B_TextPart) {
		let ind = this.parts.indexOf(child);
		let newChild = this.parts[ind + 1];
		if (newChild) return newChild;

		// return this.getNext()?.getFirstChild();
	}
	getPreviousChild(child: B_TextPart) {
		let ind = this.parts.indexOf(child);
		let newChild = this.parts[ind - 1];
		if (newChild) return newChild;
	}

	getFirstChild(): B_TextPart | undefined {
		return this.parts[0];
	}
	getLastChild(): B_TextPart | undefined {
		return this.parts[this.parts.length - 1];
	}
	getChildIndex(child: B_TextPart): number {
		return this.parts.indexOf(child);
	}

	checkIfEmpty(...newPart:B_TextPart[]){
		// clear out empty parts when adding something new
		if (this.parts.length > 1 && newPart.some(v => !v.isEmpty())) {
			// this.parts = this.parts.filter(v=>!v.isEmpty());
			for (let i = 0; i < this.parts.length; i++) {
				let p = this.parts[i];
				if (p.isEmpty()) {
					// this.removeChild(p);
					p.removeSelf();
					i--;
				}
			}
		}
	}
	addAfter(part: B_TextPart, ...newPart: B_TextPart[]) {
		newPart = super.addAfter(part,...newPart) as B_TextPart[];
		
		let ind = this.getChildIndex(part);
		if (ind != -1) this.parts.splice(ind + 1, 0, ...newPart);
		else this.parts.push(...newPart);

		this.onPostAdded_after(part,...newPart);

		this.checkIfEmpty();

		return newPart;
	}
	addBefore(part: B_TextPart, ...newPart: B_TextPart[]) {
		newPart = super.addBefore(part,...newPart) as B_TextPart[];

		let ind = this.getChildIndex(part);
		if (ind != -1) this.parts.splice(ind, 0, ...newPart);
		else this.parts.push(...newPart);

		this.onPostAdded_before(part,...newPart);

		this.checkIfEmpty(); // <-- this didn't used to be here so hopefully it's okay

		// if(this.parts.length > 1 && newPart.some(v=>!v.isEmpty())){
		// 	this.parts = this.parts.filter(v=>!v.isEmpty());
		// }
		return newPart;
	}

	removeChild(child: B_TextPart): void {
		let ind = this.getChildIndex(child);
		if (ind != -1) {
			this.note?.removeBlock(child);
			this.parts.splice(ind, 1);
		}
	}

	onBackspaceFirst(from: Block<any>): boolean {
		// console.trace("...move this B_Text into the previous...");
		if(this.note?.hist.running || cursor.dontRefillEmpties){
			return false;
		}

		let prev = this.getPrevious();
		if (!prev) prev = cursor.findNextPart(-1, undefined, this.parts[0])?.parent as Block<B_TextPart>; // for going up the chain in reverse
		// console.log("prev", prev, from); // ---- DEBUG
		// console.error("EMPTY?",this.isEmpty());
		if (prev) if (prev.canMovePartsInto(this)) {
			if (!this.isEmpty()) {
				// let first = this.parts[0];
				// let lastChild = prev.getLastChild();
				let lastChild = this.note?._loopParts(-1,prev); // <-- fixes bug where being in image caption and pressing delete to move text into the caption would cause an error and the caret to get messed up
				for (const p of [...this.parts]) {
					// console.trace("...move this B_Text into the previous...");
					p.moveTo(prev);
				}
				if(lastChild){
					lastChild.focus(lastChild.len);
				}
				// first.focus(0); // <-- hmm why was this always the one? bc it probably would be deleted everytime haha


				return true;
			}
		}

		return false;
	}

	isEmpty() {
		return this.parts.every(v => v.isEmpty());
	}

	onBackspaceInto(from: Block<any>): boolean | void {
		// console.error("backspaced into...");
		let last = this.getLastChild() as TB_Text; // <-- probably temp for now
		if (!last) return;
		// await wait(0);
		// console.error("backspace into",last,last.len);
		wait(0).then(() => {
			cursor.gotoPart(last, last.len);
			// cursor.moveBy(1);
		});

		return true; // consumed
	}

	// onChildWasRemoved<B_TextPart>(child: B_TextPart, i: number): void {
	// 	// if first child was removed and now the first remaining child is no longer a TB_Text, then put a blank one at the start
	// 	if(i == 0 && this.parts.length > 0 && !(this.parts[0] instanceof TB_Text)){
	// 		console.log("...added starting TB_Text before non-text part");
	// 		let t = new TB_Text(this,zws);
	// 		this.parts.splice(0,0,t);
	// 		if(cursor.part == child) t.focus(); // only if the part removed was already focused then move the focus to this new part
	// 	}
	// 	else super.onChildWasRemoved(child,i); // <-- wow, can't believe this broke so many things not having this here
	// }

	/**
	 * Awesome function!
	 */
	swapTextBlockTypes(f:(par:Block<any>|undefined)=>B_Text){
		let b = f(this.parent);
		this.addAfterThis(b);

		// let focusPart:B_TextPart|undefined;
		// let focusI = 0;
		// if(this.getChildren().map(v=>v.bid).includes(cursor.part?.bid))

		for(const c of this.getChildren()){
			c.moveTo(b);
		}
		
		this.removeSelf(); // <-- probably will do it already bc all of its parts are gone but just to make sure
		
		if(!cursor.part?.exists()) b.focusFirstPart();
		else{
			setTimeout(()=>{
				cursor.moveToCursor();
			},0);
		}
	}
}

export class B_Header extends B_Text{
	constructor(parent:Block<any>|undefined,level:number){
		super(parent,false);
		this.data.level = level;
	}
	
	getId(): string {
		return "header";
	}

	// @ts-ignore
	comp = markRaw(CB_Header);

	static DATA:{
		level:number;
	};

	data:typeof B_Header.DATA = {
		level:1
	};

	async serialize(c: SerializeContext): Promise<typeof B_Header.DATA>{
		let o = await super.serialize(c);
		return {
			...o,
			...this.data
		};
	}
	async parse(parent: Block<any> | undefined, c: ParseContext, data: typeof B_Header.DATA): Promise<boolean> {
		if (!await super.parse(parent, c, data)) return false;
		// this.data = {...data};
		this.data.level = data.level;
		return true;
	}
}

type ListStyle = "unordered" | "ordered";
// export class B_List extends Block<Block<any>> {
export class B_List extends ContainerBlock {
	constructor(parent: Block<any> | undefined, style: ListStyle) {
		super(parent);
		this.style = style;
	}
	getId(): string {
		return "list";
	}

	style: ListStyle;

	list: Block<any>[] = []; // TODO: might want to change this to be a B_Li or something that get's wrapped around any item that wants to go into the list (if there are properties per li that can be changed)

	comp = markRaw(CB_List);

	// getChildren(): Block<any>[] {
	// 	return this.list;
	// }

	// getNextChild(child: Block<any>): Block<any> | undefined {
	// 	let ind = this.list.indexOf(child);
	// 	let newChild = this.list[ind + 1];
	// 	if (newChild) return newChild;
	// }
	// getPreviousChild(child: Block<any>): Block<any> | undefined {
	// 	let ind = this.list.indexOf(child);
	// 	let newChild = this.list[ind - 1];
	// 	if (newChild) return newChild;
	// }

	// getFirstChild(): Block<any> | undefined {
	// 	return this.list[0];
	// }
	// getLastChild(): Block<any> | undefined {
	// 	return this.list[this.list.length - 1];
	// }
	// getChildIndex(child: Block<any>): number {
	// 	return this.list.indexOf(child);
	// }

	// removeChild(child: Block<any>): void {
	// 	let ind = this.getChildIndex(child);
	// 	if (ind != -1) {
	// 		this.note?.removeBlock(child);
	// 		this.list.splice(ind, 1);
	// 	}
	// }

	removedAlready = false; // tmp for now to prevent extra line being created within table cell
	onBackspaceFirst(from: Block<any>): boolean {
		// console.log("---------------------___TEST");
		// if(!super.onBackspaceFirst(from)) return false;

		// alert("backspace first");

		// return true;

		// let t = new 
		// console.error("-------------- REMOVE with B_List parent");
		// return false;

		// let pp = this.parent.parent;
		let pp0 = this.parent as B_List;
		let pp = this.parent?.parent as B_List;

		if (!pp0 || !pp) {
			return false;
		}
		if (!(pp instanceof B_List)) return false;

		// if(pp.list.length == 0){
		// 	pp0 = this.parent;
		// 	pp = this.parent.parent as B_List;
		// }

		if (pp && pp.list?.length > 1) {
			alert("create");
			console.log("CHILD", this.list[0], this.list[0].parent);
			let store = this.list[0] as B_Text;
			let t = new B_List(pp, pp0.style);
			// let t2 = createBlankTextBlock(t,zws);
			// let t2 = createBlankTextBlock(t,"hello");
			let t2 = store;
			t.list.push(t2);
			pp?.addAfter(pp0, t);
			// t2.focusStart();

			// this.removeSelf();

			// console.log("----_SMALL",t2);
			// console.log(toRaw(this));

			return true;

			// this.moveTo(pp,0);

			// this.dontCallRemoveSelf = true;
			// this.removeSelf();
			// this.dontCallRemoveSelf = false;
			// return false;
		}

		return false;
	}
	onRemoveSelf_old() {
		// if(!super.onRemoveSelf()) return;
		super.onRemoveSelf();
		if (this.removedAlready) return;
		this.removedAlready = true;
		// console.trace(".......add ANOTHER!",this.parent);
		if (this.parent) {
			if (this.parent instanceof B_List && false) {
				// // let t = new 
				// // console.error("-------------- REMOVE with B_List parent");
				// // return false;

				// // let pp = this.parent.parent;
				// let pp0 = this.parent as B_List;
				// let pp = this.parent.parent as B_List;

				// // if(pp.list.length == 0){
				// // 	pp0 = this.parent;
				// // 	pp = this.parent.parent as B_List;
				// // }

				// if(pp){
				// 	let t = new B_List(pp,pp0.style);
				// 	let t2 = createBlankTextBlock(t,zws);
				// 	t.list.push(t2);
				// 	pp?.addAfter(pp0,t);
				// 	t2.focusStart();
				// 	// console.log("----_SMALL",t2);
				// 	// console.log(toRaw(this));

				// 	return true;

				// 	// this.moveTo(pp,0);

				// 	// this.dontCallRemoveSelf = true;
				// 	// this.removeSelf();
				// 	// this.dontCallRemoveSelf = false;
				// 	// return false;
				// }
			}
			else {
				let t = createBlankTextBlock(this.parent);
				// this.parent?.addAfter(this,t);
				this.addAfterThis(t);
				t.focusStart();
			}
		}
	}

	// onChildWasRemoved<E>(child: E, i:number): void {
	// 	if(this.getChildrenLength() != 0){
	// 		let children = this.getChildren();
	// 		for(let j = i; j < children.length; j++){
	// 			let c = children[j];
	// 			c.removeSelf();
	// 			c.parent = this.parent;
	// 			this.parent?.addAfter(this,c);
	// 		}
	// 	}
	// }

	// 

	// addAfter(part: Block<any>, ...newPart: Block<any>[]) {
	// 	newPart = super.addAfter(part,...newPart);

	// 	let ind = this.getChildIndex(part);
	// 	if (ind != -1) this.list.splice(ind + 1, 0, ...newPart);
	// 	else this.list.push(...newPart);

	// 	this.onPostAdded_after(part,...newPart);

	// 	return newPart;
	// }
}

export class B_Image extends ContainerBlock {
	// export class B_Image extends ContainerBlock{
	constructor(parent: BlockParent) {
		super(parent);
		// this.caption = createBlankTextBlock(this);
		// this.main = createBlankTextBlock(this);
	}
	initCaption() {
		let caption = createBlankTextBlock(this);
		this.addAfter(undefined,caption);
		// this.caption = createBlankTextBlock(this);
		// super.addAfter(undefined,this.caption);
		// super.onPostAdded_after(undefined,this.caption);
		return caption;
	}

	startsEmpty(): boolean {
		return true;
	}

	// canSelect(): boolean {
	// 	return true;
	// }
	// canSelectWithClick(): boolean {
	// 	return true;
	// }
	
	// setCaption(v:B_Text|undefined) {
	// 	this.caption = v;
	// 	if(this.caption){
	// 		super.addAfter(undefined,this.caption);
	// 		super.onPostAdded_after(undefined,this.caption);
	// 	}
	// 	return this.caption;
	// }
	getId(): string {
		return "image";
	}
	// vvv - for custom rect around image
	// getInlineRects(): Rect[] {
	// 	let r = this.getElm()?.getBoundingClientRect();
	// 	if (!r) return [];
	// 	return [{
	// 		x: r.x,
	// 		y: r.y,
	// 		w: r.width,
	// 		h: r.height
	// 	}];
	// }

	static DATA:{
		url:string;
		// w:number;
		// h:number;
		r:number;
		w?:number;
	}

	async serialize(c: SerializeContext): Promise<typeof B_Image.DATA> {
		let o = await super.serialize(c);
		let d:typeof B_Image.DATA = {
			...o,
			url:this.url,
			r:(!this.lastWidth || !this.lastHeight) ? 1.75 : this.lastWidth / this.lastHeight,
			// w:this.lastWidth,
			// h:this.lastHeight
		};

		let w2 = this.w;
		if(w2 > 1) w2 = 1;
		if(w2 < 0.02) w2 = 0.02;
		w2 = parseFloat(w2.toFixed(3));
		if(this.w < 1) d.w = w2;

		return d;
	}
	async parse(parent: Block<any>, c: ParseContext, data: typeof B_Image.DATA): Promise<boolean> {
		if (!await super.parse(parent, c, data)) return false;

		this.url = data.url;
		// this.lastWidth = data.w;
		// this.lastHeight = data.h;
		this.aspectRatio = data.r;
		this.w = data.w ?? 1;

		return true;
	}

	comp = markRaw(CB_Image);

	url = "";
	lastWidth = 0;
	lastHeight = 0;
	aspectRatio = 1.75;
	_w = 1;
	set w(v:number){
		this._w = Math.min(1,Math.max(0.02,v));
	}
	get w(){
		return this._w;
	}

	// main!: B_Text; // TODO: hopefully this is ok!!
	// private caption: B_Text | undefined;
	// getCaption(){
	// 	return this.caption;
	// }

	// getChildren(): B_Text[] {
	// 	if (this.caption) return [this.caption];
	// 	return [];
	// }

	// getFirstChild(): B_Text | undefined {
	// 	return this.caption;
	// }
	// getLastChild(): B_Text | undefined {
	// 	return this.caption;
	// 	// return;
	// }
	// getNextChild(child: B_Text): B_Text | undefined {
	// 	return;
	// }
	// getPreviousChild(child: B_Text): B_Text | undefined {
	// 	return;
	// }
	// getChildIndex(child: B_Text): number {
	// 	if (child == this.caption) return 0;
	// 	return -1;
	// }

	// removeChild(child: B_Text): void {
	// 	if (child == this.caption) {
	// 		this.note?.removeBlock(child);
	// 		this.caption = undefined;
	// 		// this.caption = new B_Text(this);
	// 		// this.caption.parts = [
	// 		// 	new TB_Text(this.caption, zws)
	// 		// ];
	// 	}
	// }

	// addAfter(part: Block<any>, ...newPart: Block<any>[]): void {
	// 	super.addAfter(part,...newPart);

	// 	for (const p of newPart) {
	// 		p.parent = this.parent;
	// 	}
		
	// 	this.onPostAdded_after(part,...newPart);
		
	// 	return this.parent?.addAfter(this, ...newPart);
	// }
	// addBefore(part: Block<any>, ...newPart: Block<any>[]): void {
	// 	super.addBefore(part,...newPart);

	// 	for (const p of newPart) {
	// 		p.parent = this.parent;
	// 	}

	// 	this.onPostAdded_before(part,...newPart);
		
	// 	return this.parent?.addBefore(this, ...newPart);
	// }

	// onChildWasRemoved<E>(child: E, i: number): void {
	// 	super.onChildWasRemoved(child, i);
	// 	if (this.getChildrenLength() == 0) {
	// 		// alert("on child was removed img");
	// 		this.initCaption();
	// 		// this.caption = new B_Text(this);
	// 		// this.caption.addChild(new TB_Text(this.caption,zws));
	// 		// this.caption.parts = [
	// 		// 	new TB_Text(this.caption, zws)
	// 		// ];
	// 	}
	// }
}

export class B_TableCell extends Block<any> {
	constructor(parent: BlockParent) {
		super(parent);
		// this.item = new B_Text(this);
		// let part = new TB_Text(this.item,"One table cell!");
		// this.item.parts = [part];
		// this.list = [
		// 	// new B_Text(this)
		// 	createBlankTextBlock(this),
		// ];
		// setTimeout(()=>{
		// 	let ind = this.parent?.getChildIndex(this);
		// 	// part.text += " - "+ind;
		// 	((this.list[0] as B_Text).parts[0] as TB_Text).text += " - "+ind; // debugging
		// },0);
	}
	getId(): string {
		return "table-cell";
	}

	applyContextCheck(ctx: ContextCheckCtx): void {
		if(ctx.b.parent?.parent == this && this.getChildIndex(ctx.b.parent) == 0){
			ctx.c.set("backspaceLineStart",false,this);
		}
		if(ctx.b.parent?.parent == this && this.getChildrenLength() <= 1){
			ctx.c.set("userRemovable",false,this);
		}
	}

	userRemovable(): boolean {
		return false;
	}
	
	// canRemoveChild(c: Block<any>): boolean {
	// 	if(this.getChildrenLength() == 1){
	// 		return false;
	// 	}
	// 	return true;
	// }
	
	// item?:B_Text;
	list: Block<any>[] = [];

	comp = markRaw(CB_TableCell);

	// getChildren(): B_Text[] {
	getChildren(): Block<any>[] {
		// return this.item ? [this.item] : [];
		return this.list;
	}

	getFirstChild(): Block<any> | undefined {
		// return this.item;
		return this.list[0];
	}
	getLastChild(): Block<any> | undefined {
		// return this.item;
		return this.list[this.list.length - 1];
	}
	// getNextChild(child: B_Text): B_Text | undefined {
	// 	return;
	// }
	// getPreviousChild(child: B_Text): B_Text | undefined {
	// 	return;
	// }
	getNextChild(child: Block<any>): Block<any> | undefined {
		let ind = this.list.indexOf(child);
		let newChild = this.list[ind + 1];
		if (newChild) return newChild;
	}
	getPreviousChild(child: Block<any>): Block<any> | undefined {
		let ind = this.list.indexOf(child);
		let newChild = this.list[ind - 1];
		if (newChild) return newChild;
	}
	getChildIndex(child: Block<any>): number {
		// if(child == this.item) return 0;
		// return -1;

		return this.list.indexOf(child);
	}

	removeChild(child: Block<any>): void {
		// if(child == this.item){
		// 	this.note?.removeBlock(child);
		// 	this.item = undefined;
		// }
		let ind = this.getChildIndex(child);
		if (ind != -1) {
			this.note?.removeBlock(child);
			this.list.splice(ind, 1);
		}
	}

	addAfter(part: Block<any>, ...newPart: Block<any>[]){
		newPart = super.addAfter(part,...newPart);

		let ind = this.getChildIndex(part);
		if (ind != -1) this.list.splice(ind + 1, 0, ...newPart);
		else this.list.push(...newPart);

		this.onPostAdded_after(part,...newPart);

		return newPart;
	}
	addBefore(part: Block<any>, ...newPart: Block<any>[]) {
		newPart = super.addBefore(part,...newPart);

		let ind = this.getChildIndex(part);
		if (ind != -1) this.list.splice(ind, 0, ...newPart);
		else this.list.push(...newPart);

		this.onPostAdded_before(part,...newPart);

		return newPart;
	}

	onChildWasRemoved<E>(child: E): void {
		// nothing, we don't want the cell to be removed when there's nothing in it

		// console.log("check",this.getChildrenLength(),this.parent?.getChildrenLength());
		// if(false){
			if (this.getChildrenLength() == 0) {
				// console.log("check2");

				
				// let t = createBlankTextBlock(this);
				// this.list.push(t);


				// console.log("..................",this.parent?.exists(),this.exists());
				
				// console.warn("add child",this.note?.hist.running,this.note?.hist.active);
				if(!cursor.dontRefillEmpties) this.addChild(createBlankTextBlock(this));
				// }
			}
		// }

		// if(this.parent?.getChildrenLength() == 1){

		// }
	}
	removeSelf(): void {
		// if (this.getChildrenLength() == 0) {
		// 	// console.log("check2");
		// 	// let t = createBlankTextBlock(this);
		// 	// this.list.push(t);
		// 	console.warn("add child",this.note?.hist.running);
		// 	if(!this.note?.hist.running){
		// 		this.addChild(createBlankTextBlock(this));
		// 		return;
		// 	}
		// }

		// let ha = this.note?.hist.active;
		// if(ha && (ha.id as CoreHAType) == "backspace-line-start") if(this.parent?.getChildrenLength() == 1){
		// 	return;
		// }

		// if(this.parent?.getChildrenLength() == 1){
		// 	return;
		// }
		
		
		super.removeSelf();
	}
}

export type TextAlignment = "left" | "center" | "right";
export type TableColumnType = "text" | "number";

export class TableColumn {
	constructor(id: number, width:number) {
		this.id = id;
		this.width = width;
	}
	id: number;

	// width?: number; // if no width then it's free form based on others
	width:number; // <-- it's now required
	align: TextAlignment = "left";
	type: TableColumnType = "text";

	// resizable = true;
	frozen = false; // can't resize
	hidden = false;
	color?: string;
	header?: string;

	serialize(){
		let t = this;
		let d = {
			id:t.id,
			w:t.width,
		} as any;

		if(t.align != "left") d.a = t.align;
		if(t.type != "text") d.t = t.type;
		
		if(t.frozen) d.froze = t.frozen;
		if(t.hidden) d.hide = true;
		if(t.color) d.c = t.color;
		if(t.header) d.head = t.header;

		return d;
	}
	parse(data:any){
		this.id = data.id;
		this.width = data.w;
		
		this.align = data.a ?? "left";
		this.type = data.t ?? "text";

		this.frozen = data.froze ?? false;
		this.hidden = data.hide ?? false;
		this.color = data.c;
		this.header = data.head;
	}
}

// export class B_Table extends Block<B_TableCell> {
export class B_Table extends ContainerBlock {
	constructor(parent: BlockParent, w: number, h: number) {
		super(parent);
		this.w = w;
		this.h = h;
		// this.setupRowsCols();
	}
	getId(): string {
		return "table";
	}
	w: number;
	h: number;

	_cid = 0;
	columns: TableColumn[] = [];

	canAddChild(c: Block<any>): boolean {
		return c instanceof B_TableCell;
	}
	onChildAdded(child: Block<any>): boolean {
		// return child instanceof B_TableCell;
		return true;
	}

	// onBackspaceFirst(from: Block<any>): boolean {
	// 	console.log("backspace first");
	// 	// for(const row of this.cells){
	// 		// for(const c of row){
	// 	for(const c of this.list){
	// 			let str = "";
	// 			let loop = (b:Block<any>)=>{
	// 				if(b instanceof B_Text){
	// 					for(const p of b.getChildren()){
	// 						str += p.text;
	// 					}
	// 				}
	// 				else{
	// 					for(const child of b.getChildren()){
	// 						loop(child);
	// 					}
	// 				}
	// 			};
	// 			loop(c);
	// 			console.log(`str: [${str}]`);
	// 			str = str.replace(/\u200B/g,"").trim();
	// 			if(str != ""){
	// 				console.log("found non empty");
	// 				return false; // don't consume
	// 			}
	// 		// }
	// 	}

	// 	let after = this.getNext();
	// 	if(!after){
	// 		after = this.getPrevious();
	// 		if(after) after.focusFirstPart(false,true);
	// 	}
	// 	else{
	// 		after.focusFirstPart();
	// 	}

	// 	this.removeSelf();
		
	// 	return true;
	// 	// if(cursor.tmpSel){
	// 	// 	console.log(cursor.tmpSel.startPart?.getSpan(),cursor.tmpSel.startI,cursor.tmpSel.endPart?.getSpan(),cursor.tmpSel.endI);
	// 	// }
	// 	// return false;
	// }
	onBackspaceInto(from: Block<any>): boolean | void {
		console.log("!!!!asd");
		return false;
	}

	async serialize(c: SerializeContext): Promise<{}> {
		let o = await super.serialize(c);
		return {
			...o,
			w: this.w,
			h: this.h,
			cols: this.columns.map(v=>v.serialize())
		};
	}
	async parse(parent: Block<any>, c: ParseContext, data: any): Promise<boolean> {
		if (!await super.parse(parent, c, data)) return false;

		let oldW = this.w;
		let oldH = this.h;
		
		if(oldW != data.w || oldH != data.h){
			this.w = data.w;
			this.h = data.h;
			this.setupRowsCols(false);
		}

		console.log("cols",this.columns,this.w,data.cols);

		for(let i = 0; i < this.w; i++){
			let cData = data.cols?.[i];
			if(cData) this.columns[i].parse(cData);
		}

		return true;
	}

	addColumn(i = this.w, width:number) {
		let c = new TableColumn(this._cid++,width);
		this.columns.splice(i, 0, c);
		return c;
	}
	addRow(i = this.h) {
		let row: B_TableCell[] = [];
		for (let i = 0; i < this.w; i++) {
			row.push(new B_TableCell(this));
		}
		// this.cells.push(...row);
		this.addChild(...row);
	}

	setupRowsCols(addCells = true) {
		// this.cells = [];
		this.clearChildren();
		for (let y = 0; y < this.h; y++) {
			// let row: B_TableCell[] = [];
			// this.addChild(...row);
			if (addCells) for (let i = 0; i < this.w; i++) {
				let c = new B_TableCell(this);
				this.addChild(c);
				c.addChild(createBlankTextBlock(c, zws));
				// c.list.push(createBlankTextBlock(c, zws));
				// row.push(c);
			}
		}

		// setup columns
		// let tabW = 457;
		// for (let x = 0; x < this.w; x++) {
		// 	let c = this.addColumn(undefined,tabW / this.w);
		// }


		// auto set widths for columns after creating...
		
		// setTimeout(()=>{
			// let tabR = this.getElm()?.getBoundingClientRect();
			let tabR = this.parent?.getElm()?.getBoundingClientRect();
			if(!tabR) tabR = {
				width:600,
				bottom:0,
				height:0,
				left:0,
				right:0,
				toJSON:()=>{},
				top:0,
				x:0,
				y:0,
			};
			// console.log("parent",this.parent?.getElm(),this,this.parent);
			let tabW = 457;
			if(tabR) tabW = tabR.width - 10; // 5px of padding on each side
			// console.log(tabR.width);

			for (let x = 0; x < this.w; x++) {
				// let c = this.columns[x];
				// c.width = tabW / this.w;
				let c = this.addColumn(undefined,tabW / this.w);
			}

		// },0);
	}

	//

	comp = markRaw(CB_Table);

	// cells: B_TableCell[][] = [];
	// cells: B_TableCell[] = [];

	// WIP
	// addAfter(part: B_TableCell, ...newPart: B_TableCell[]): void {
	// 	super.addAfter(part,...newPart);

	// 	let ind = this.getChildIndex(part);
	// 	if (ind != -1) {
	// 		let x = Math.floor(ind % this.w);
	// 		let y = Math.floor(ind / this.w);
	// 		this.cells[y][x] = newPart[0];
	// 	}

	// 	this.onPostAdded_after(part,...newPart);
	// 	// if (ind != -1) this.cells.splice(ind + 1, 0, ...newPart);
	// }
	// addBefore(part: B_TableCell, ...newPart: B_TableCell[]): void {
	// 	// super.addBefore(part,...newPart);

	// 	let ind = this.getChildIndex(part);

	// 	// this.onPostAdded_before(part,...newPart);
	// 	// if (ind != -1) this.cells.splice(ind, 0, ...newPart);
	// }

	// getChildren(): B_TableCell[] {
	// 	return this.cells.flat(1);
	// }

	// getFirstChild(): B_TableCell | undefined {
	// 	return this.cells[0][0];
	// }
	// getLastChild(): B_TableCell | undefined {
	// 	return this.cells[this.h - 1][this.w - 1];
	// }
	// getNextChild(child: B_TableCell): B_TableCell | undefined {
	// 	let all = this.cells.flat(1);
	// 	let ind = all.indexOf(child);
	// 	if (ind == -1) return;
	// 	return all[ind + 1];
	// }
	// getPreviousChild(child: B_TableCell): B_TableCell | undefined {
	// 	let all = this.cells.flat(1);
	// 	let ind = all.indexOf(child);
	// 	if (ind == -1) return;
	// 	return all[ind - 1];
	// }
	// getChildIndex(child: B_TableCell): number {
	// 	let all = this.cells.flat(1);
	// 	return all.indexOf(child);
	// }

	// removeChild(child: B_TableCell): void {

	// }

	canMovePartsInto(from: Block<any>): boolean {
		return false;
	}
}

export class B_Toggle extends ContainerBlock{
	getId(): string {
		return "toggle";
	}
	comp = markRaw(CB_Toggle);

	data = {
		opened:true
	};

	setOpened(v:boolean){
		let last = this.data.opened;
		this.data.opened = v;
		if(last != v){
			this.addModifyChangeSync();
		}

		// vvv - if it's closing make sure to fix the cursor afterward if needed
		if(!v){
			let ind = cursor.part?.getBlock()?.getIndex();
			console.log("closing",ind);
			if(ind != undefined && ind > 0){ // <-- bc 0 is ok, the first line will stay there
				this.focusFirstPart(true,true);
			}
		}
	}

	async serialize(c: SerializeContext):Promise<Record<string,any>>{
		let o = await super.serialize(c);
		return {
			...o,
			...this.data
		};
	}

	async parse(parent: Block<any>, c: ParseContext, data: typeof this['data']) {
		if (!await super.parse(parent, c, data)) return false;
		this.data.opened = data.opened;
		return true;
	}

	onChildAdded(child: Block<any>): boolean {
		if(!super.onChildAdded(child)) return false;
		if(!this.note?.hist.started) return true; // <-- fixes it opening always if there was stuff in the toggle when if it was saved while closed

		this.setOpened(true);

		return true;
	}
}

export class B_Checklist extends ContainerBlock{
	getId(): string {
		return "checklist";
	}
	comp = markRaw(CB_Checklist);

	static DATA:{
		checkMap:Record<number,boolean>;
	};
	data:typeof B_Checklist.DATA = {
		checkMap:{}
	};

	async serialize(c: SerializeContext):Promise<Record<string,any>>{
		let o = await super.serialize(c);
		return {
			...o,
			...this.data
		};
	}

	async parse(parent: Block<any>, c: ParseContext, data: typeof this['data']) {
		if (!await super.parse(parent, c, data)) return false;
		this.data.checkMap = {...data.checkMap};
		return true;
	}

	onChildWasRemoved<E>(child:E, i: number): void {
		if(child instanceof Block){ // ... umm why?
			delete this.data.checkMap[child.bid];
		}
	}
}

export class B_Li extends ContainerBlock{
	getId(): string {
		return "li";
	}
	comp = markRaw(CB_Li);
}

export type VideoType = "local" | "youtube";
export type VideoDataLocal = {
	type:"local";
	path:string;
};
export type VideoDataYouTube = {
	type:"youtube";
	id:string;
};
export type VideoData = VideoDataLocal | VideoDataYouTube;

export type VideoSingleItem = {
	type:"single";
	timestamp:number;
	// b:Block<any>;
};
export type VideoRangeItem = {
	type:"range";
	startTime:number;
	endTime:number;
	// b:Block<any>;
};
export class B_VideoItem extends ContainerBlock{
	getId(): string {
		return "video_item";
	}

	getStartTime(){
		if(this.data.type == "single") return this.data.timestamp;
		else return this.data.startTime;
	}

	setTimestamp(timestamp:number){
		this.data.type = "single";
		if(this.data.type == "single"){
			this.data.timestamp = timestamp;
		}
		this.addModifyChangeSync();
	}

	static DATA:VideoSingleItem|VideoRangeItem;
	data:typeof B_VideoItem.DATA = {
		timestamp:0,
		type:'single'
	};

	async serialize(c: SerializeContext): Promise<typeof B_VideoItem.DATA> {
		let o = await super.serialize(c);
		let d:typeof B_VideoItem.DATA = {
			...o,
			...this.data
		};

		return d;
	}
	async parse(parent: Block<any>, c: ParseContext, data: typeof B_VideoItem.DATA): Promise<boolean> {
		if (!await super.parse(parent, c, data)) return false;

		this.data = {...data};

		return true;
	}

	comp = markRaw(CB_VideoItem);
}
// export class B_Video extends Block<B_VideoItem>{
export class B_Video extends ContainerBlock{
	constructor(parent: BlockParent) {
		super(parent);
	}
	// initCaption() {
	// 	let caption = createBlankTextBlock(this);
	// 	this.addAfter(undefined,caption);
	// 	return caption;
	// }

	declare list:B_VideoItem[];

	startsEmpty(): boolean {
		return true;
	}

	getId(): string {
		return "video";
	}

	static DATA:{
		data?:VideoData;
		// id?:string;
		w:number;
		open:boolean;
		useScroll:boolean;
	}
	data:typeof B_Video.DATA = {
		data:undefined,
		w:1,
		open:true,
		useScroll:false
	};

	setOpened(v:boolean){
		let last = this.data.open;
		this.data.open = v;
		if(last != v){
			this.addModifyChangeSync();
		}

		// vvv - if it's closing make sure to fix the cursor afterward if needed
		if(!v){
			// let ind = cursor.part?.getBlock()?.getIndex();
			// if(ind != undefined && ind > 0){ // <-- bc 0 is ok, the first line will stay there
			// 	this.focusFirstPart(true,true);
			// }
		}
		else{
			this.focusFirstPart();
		}
	}
	setUseScroll(v:boolean){
		let last = this.data.useScroll;
		this.data.useScroll = v;
		if(last != v){
			this.addModifyChangeSync();
		}

		cursor.moveToCursor();
	}

	toggleOpen(){
		this.setOpened(!this.data.open);
		// // console.log("this",this,this?.data);
		// this.data.open = !this.data.open;
		// this.addModifyChangeSync();

		// if(this.data.open) this.focusFirstPart();
	}
	toggleUseScroll(){
		this.setUseScroll(!this.data.useScroll);
	}
	
	onChildAdded(child: Block<any>): boolean {
		if(!super.onChildAdded(child)) return false;
		if(!this.note?.hist.started) return true;

		this.setOpened(true);

		return true;
	}

	// sortList(){
	// 	this.list.sort((a,b)=>{
	// 		let w1 = a.data.type == "single" ? a.data.timestamp : 0;
	// 		let w2 = b.data.type == "single" ? b.data.timestamp : 0;
	// 		return w1 - w2;
	// 	});
	// }
	getNewIndex(item:B_VideoItem){
		let time = item.getStartTime();
		for(let i = 0; i < this.list.length; i++){
			let item2 = this.list[i];
			let time2 = item2.getStartTime();

			if(time2 > time) return i;
		}
	}

	// list:(VideoSingleItem | VideoRangeItem)[] = [];

	// getChildren(): B_VideoItem[] {
	// 	return [...this.list];
	// }
	// getFirstChild(): Block<any> | undefined {
	// 	return this.getChildren()[0];
	// }
	// getLastChild(): Block<any> | undefined {
	// 	return this.getChildren()[this.list.length-1];
	// }
	// removeChild(child: Block<any>): void {
	// 	let ind = this.getChildIndex(child);
	// 	if (ind != -1) {
	// 		this.note?.removeBlock(child);
	// 		this.list.splice(ind, 1);
	// 	}
	// }
	// getChildIndex(child: Block<any>): number {
	// 	return this.list.findIndex(v=>v.b.bid == child.bid);
	// }
	// getNextChild(child: Block<any>): Block<any> | undefined {
	// 	let ind = this.getChildIndex(child);
	// 	let newChild = this.list[ind + 1]?.b;
	// 	if (newChild) return newChild;
	// }
	// getPreviousChild(child: Block<any>): Block<any> | undefined {
	// 	let ind = this.getChildIndex(child);
	// 	let newChild = this.list[ind - 1]?.b;
	// 	if (newChild) return newChild;
	// }
	
	// 

	async serialize(c: SerializeContext): Promise<typeof B_Video.DATA> {
		let o = await super.serialize(c);
		let d:typeof B_Video.DATA = {
			...o,
			data:this.data.data ? {...this.data.data} : undefined,
			// id:this.data.id,
			w:1,
			open:this.data.open,
			useScroll:this.data.useScroll
		};

		let w2 = this.data.w;
		if(w2 > 1) w2 = 1;
		if(w2 < 0.02) w2 = 0.02;
		w2 = parseFloat(w2.toFixed(3));
		if(this.data.w < 1) d.w = w2;

		return d;
	}
	async parse(parent: Block<any>, c: ParseContext, data: typeof B_Video.DATA): Promise<boolean> {
		if (!await super.parse(parent, c, data)) return false;

		if(data.data) this.data.data = {...data.data};
		else{
			data.data = undefined;
		}
		this.data.w = data.w ?? 1;
		this.data.open = data.open ?? false;
		this.data.useScroll = data.useScroll ?? false;

		return true;
	}

	comp = markRaw(CB_Video);

	addTimestamp(timestamp:number){
		let vb = this;
		let cont = new B_VideoItem(vb);
		cont.setTimestamp(timestamp);
		let newI = this.getNewIndex(cont);
		vb.addChildBeforeIndex(newI,cont);
		// vb.addChild(cont);
		let b = createBlankTextBlock(cont,"");
		cont.addChild(b);

		// vb.sortList();
		vb.addModifyChangeSync();

		b.focusFirstPart();
	}
}

export class B_Draw extends ContainerBlock{
	getId(): string {
		return "draw";
	}

	startsEmpty(): boolean {
		return true;
	}

	static DATA:{

	};
	data:typeof B_Draw.DATA = {

	};

	async serialize(c: SerializeContext): Promise<typeof B_Draw.DATA> {
		let o = await super.serialize(c);
		let d:typeof B_Draw.DATA = {
			...o
		};
		return d;
	}
	async parse(parent: Block<any> | undefined, c: ParseContext, data: typeof B_Draw.DATA): Promise<boolean> {
		if(!await super.parse(parent,c,data)) return false;

		return true;
	}

	comp = markRaw(CB_Draw);
}

export class B_DrawItem extends ChildlessBlock{
	getId(): string {
		return "draw_item";
	}

	startsEmpty(): boolean {
		return true;
	}

	static DATA:{

	};
	data:typeof B_Draw.DATA = {

	};

	async serialize(c: SerializeContext): Promise<typeof B_Draw.DATA> {
		let o = await super.serialize(c);
		let d:typeof B_Draw.DATA = {
			...o
		};
		return d;
	}
	async parse(parent: Block<any> | undefined, c: ParseContext, data: typeof B_Draw.DATA): Promise<boolean> {
		if(!await super.parse(parent,c,data)) return false;

		return true;
	}

	comp = markRaw(CB_DrawItem);
}

export class B_HR extends ChildlessBlock{
	getId(): string {
		return "hr";
	}
	onChildWasRemoved<E>(child: E, i: number): void {
		
	}
	canAddChild(c: Block<any>): boolean {
		return false;
	}
	isEmptyAndRemovable(): boolean {
		return false;
	}
	canSelect(): boolean {
		return false;
	}
	canSelectWithClick(): boolean {
		return false;
	}
	
	comp = markRaw(CB_HR);

	data = {
		type:0
	};

	async serialize(c: SerializeContext): Promise<any> {
		let o = super.serialize(c);
		return {
			...o,
			data:{...this.data}
		};
	}
	async parse(parent: Block<any> | undefined, c: ParseContext, data: any): Promise<boolean> {
		if(!await super.parse(parent,c,data)) return false;

		this.data = {...data.data};

		return true;
	}

	// 

	// onBackspaceInto(from: Block<any>): boolean | void {
	// 	this.removeSelf();
	// 	return true;
	// }
}

function isAlpha(char: string) {
	return !!char.match(/[a-zA-Z0-9_]/);
}
function isSym(char: string) {
	return !isAlpha(char) && !isSpace(char);
}
function isSpace(char: string) {
	return char.trim() == "";
}
function getCharType(char: string) {
	return isAlpha(char) ? 0 : isSym(char) ? 1 : isSpace(char) ? 2 : -1;
}

function tmpIsTextPart(b: Block<any>): b is B_TextPart {
	return true;
};

export function isValidTextPart(b?: Block<any>) {
	if (!b) return false;
	return (b instanceof B_TextPart && b.span);
}

// let _flip = false;
// setInterval(()=>{
// 	if(cursor.tmpSel.enabled && !mouseDown[0]){
// 		_flip = !_flip;
// 		let d = cursor.tmpSel;
// 		// let fakeInp = document.querySelector(".note-main-inp");
// 		let fakeInp = document.querySelector(".test-editor")!.children[0]!.firstChild;
// 		// console.log(fakeInp);
// 		if(_flip){
// 			(cursor.part as B_TextPart)?.focus();
// 		}
// 		else if(d.startNode && d.endNode){
// 			let s = getSelection();
// 			if(!s) return;
// 			s.removeAllRanges();
// 			let r = document.createRange();
// 			r.setStart(d.startNode,d.startI);
// 			r.setEnd(d.endNode,d.endI);

// 			// let r2 = document.createRange();
// 			// r2.setStart(fakeInp,2);
// 			// r2.setEnd(fakeInp,6);

// 			s.addRange(r);
// 			// s.addRange(r2);

// 			// console.log("count",s.rangeCount);
// 		}
// 	}
// },500);

// blink timer
let blinkTimer: number;
function startBlinkTimer() {
	blinkTimer = setInterval(() => {
		blinkCursor.value = !blinkCursor.value;
	}, 750);
}
export function restartBlink() {
	if (blinkTimer != undefined) clearInterval(blinkTimer);
	blinkCursor.value = true;
	startBlinkTimer();
}
export const blinkCursor = ref(true);
startBlinkTimer();

export class Cursor2 {
	constructor() {
		// this.context = reactive(new ContextTree());
		this.context = new ContextTree(); // <-- not sure if reactive is needed or not here for now
	}
	// current note
	note?: Note;

	focused = false;

	inpText = "";

	get scrollX(){
		return this.note?.scrollX ?? 0;
	}
	get scrollY(){
		return this.note?.scrollY ?? 0;
	}

	context:ContextTree;
	_lastPart:B_TextPart|undefined;
	_lastSi = -1;
	runCtx(){
		if(this.part == this._lastPart && this.si == this._lastSi) return;

		if(this.tmpSel?.enabled) this.context.reset();
		else if(this.part){
			this.context.run(this.part);
		}

		this._lastPart = this.part;
		this._lastSi = this.si;
	}

	dragging = false;

	dontAutoScroll = false;
	dontRefillEmpties = false;

	selParts = new Set<Block<any>>(); // <-- maybe temp for now

	startPart: B_TextPart | undefined;
	startSi = 0;
	setStart() {
		this.clearSel(); // <-- not sure if this is needed
		this.startPart = this.part as B_TextPart;
		this.startSi = this.si;
	}
	// lastSaveSel = -99999;
	normalizeSel() {
		if (!this.tmpSel?.enabled) return;
		return; // <-- this function may not be needed anymore but i'm not sure 1/30/26
	}
	setTmpSel(startPart: B_TextPart, startI: number, endPart: B_TextPart, endI: number) {
		let s = this.tmpSel;
		// let preStartPart = this.startPart;

		this.startPart = startPart;
		this.startSi = startI;
		this.part = endPart;
		this.si = endI;
		this.moveToCursor();
		
		// s.enabled = true;
		// s.startPart = startPart;
		// s.startI = startI;
		// s.endPart = endPart;
		// s.endI = endI;

		// console.log("SET TMP",startPart.getSpan(),endPart.getSpan());

		// let p1 = s.startPart?.getPath();
		// let p2 = s.endPart.getPath();
		// if (p1 && p2) {
		// 	let dir = comparePaths(p1, p2);
		// 	if (dir == 0) dir = (this.tmpSel.startI - this.tmpSel.endI);
		// 	this.tmpSel.reverse = (dir > 0);
		// }
		this.saveSel(); // <-- hopefully this is ok instead, seems like this would fix some problems where this wasn't as updated as saveSel()
		this.moveToCursor();

		this.flagUpdateSel();
	}
	saveSel() {
		// let now = performance.now();
		// let time = now - this.lastSaveSel;
		// if(time < 17) return; // let's just cap it at 60 fps roughly for now
		// this.lastSaveSel = now;

		// let s = getSelection();
		// if(!s) return;
		// if(s.rangeCount == 0) return;
		// let r = s.getRangeAt(0);
		// if(r.startContainer.nodeType != document.TEXT_NODE) return;
		// console.log(r.startContainer != undefined);
		// this.tmpSel.startNode = r.startContainer;
		// this.tmpSel.startI = r.startOffset;
		// this.tmpSel.endNode = r.endContainer;
		// this.tmpSel.endI = r.endOffset;

		// mod endings if they're on the last place to 0 of the next to hopefully catch issues where selection doesn't collapse over boundaries
		let startI = this.startSi;
		let startPart = this.startPart;
		let afterStart = this.startPart?.getNext() as B_TextPart; // <-- NOTE: going to assume that you can only select B_TextParts using tmpSel
		if (this.startPart?.len == startI && afterStart) {
			startI = 0;
			startPart = afterStart;
		}

		let endI = this.si;
		let endPart = this.part as B_TextPart;
		let afterEnd = this.part?.getNext() as B_TextPart; // <-- NOTE: going to assume that you can only select B_TextParts using tmpSel
		if (endPart?.len == endI && afterEnd) {
			endI = 0;
			endPart = afterEnd;
		}
		// 


		if (startPart == endPart && startI == endI) { // auto collapse selection when clicking or it goes back to no selection -- also fixes bug of zero width selection having min width shown
			this.clearSel(false);
			return;
		}

		this.tmpSel.enabled = true;
		this.tmpSel.startPart = startPart;
		this.tmpSel.startI = startI;
		this.tmpSel.endPart = endPart;
		this.tmpSel.endI = endI;

		if (!this.tmpSel.startPart || !this.tmpSel.endPart) {
			this.clearSel();
			return;
		}

		let p1 = this.tmpSel.startPart?.getPath();
		let p2 = this.tmpSel.endPart.getPath();
		if (p1 && p2) {
			let dir = comparePaths(p1, p2);
			if (dir == 0) dir = (this.tmpSel.startI - this.tmpSel.endI);
			this.tmpSel.reverse = (dir > 0);
		}
	}
	clearSel(clearStart = true) {
		if (clearStart) {
			this.startPart = undefined;
			this.startSi = 0;
		}

		this.tmpSel.enabled = false;
		this.tmpSel.startPart = undefined;
		// this.tmpSel.startNode = undefined;
		this.tmpSel.startI = 0;
		this.tmpSel.endPart = undefined;
		// this.tmpSel.endNode = undefined;
		this.tmpSel.endI = 0;
		this.tmpSel.reverse = false;
		this.flagUpdateSel(); // <-- new: auto update the actual selection here
	}
	selectAll() {
		if (!this.note) return;
		

		// DEBUG
		// console.log("FIRST", loop(1,this.note));
		// console.log("--ITER:",iter);
		// iter = 0;
		// console.log("LAST", loop(-1,this.note));
		// console.log("--ITER:",iter);

		// 
		let firstPart = this.note._loopParts(1,this.note);
		let lastPart = this.note._loopParts(-1,this.note);
		if(!firstPart || !lastPart){
			console.warn("can't select all bc couldn't find a start or end part");
			return;
		}

		this.setTmpSel(
			firstPart,0,
			lastPart,lastPart.len
		);
	}
	getFirstPart(){
		return this.note?.getFirstPart();
	}
	getLastPart(){
		return this.note?.getLastPart();
	}

	blockSel = shallowReactive({
		list:[] as Block<any>[]
	});

	_tmpSel = shallowReactive({
		enabled: false,
		startPart: undefined as B_TextPart | undefined,
		// startNode:undefined as Node|undefined,
		startI: 0,
		endPart: undefined as B_TextPart | undefined,
		// endNode:undefined as Node|undefined,
		endI: 0,
		reverse: false
	});

	get tmpSel(){
		// if(this.blockSel.list.length) return;
		return this._tmpSel;
	}

	/**
	 * System method to associate a specific note with this cursor
	 */
	attachToNote(note: Note|undefined) {
		if(note?._dontAllowCursor) return false;
		if(!note){
			this.note = undefined;
			return false;
		}
		// vvv - disabled for now
		// if(note.isReadonly()) return false; // for now can't put the cursor at all in readonly notes
		this.note = note;

		return true;
	}

	startHA(id:CoreHAType){
		this.note?.hist.start(id);
	}

	/**
	 * The main method for simply adding text at the current caret location
	 */
	async add(text: string, isPaste=false, customMoveByAmt?:number) {
		if(!this.note) return;
		
		if (this.tmpSel.enabled) {
			await this.backspaceSel(); // if there's a selection, remove the text
			// return; // <-- don't return bc we want it to still add the text after
		}

		if (text == "") {
			console.warn("no text to add");
			return; // no text to add
		}

		if (!this.part) {
			// this.part = this.note?.getPartByNode(this.node); // new: self fix for quick typing with arrow key change // new: not needed anymore since node is now computed from part
		}

		// console.log("part",this.part,this.node,this.si,text);
		if (!this.part) {
			console.log("no part", this.node);
			return;
		}

		// console.warn("TEST TEST",this.part,this.node?.textContent,this.si);

		this.startHA(isPaste ? "paste-text" : "type");

		if (!(this.part as B_TextPart).isEditable()) {
			// if(!(this.part.getNext() as B_TextPart).isEditable() || !this.part.getNext()){ // if the next one isn't editable either
			let p = new TB_Text(this.part.parent, text);
			let preNext = this.part.getNext();
			p.cloneFormattingFrom(preNext instanceof TB_Text ? preNext : (this.part as TB_Text));
			if (this.isStartOfSubLine()) {
				this.part.addBeforeThis(p);
				await p.focus(p.len);
			}
			else {
				this.part.addAfterThis(p);
				await p.focus(p.len);
			}
			let next = p.getNext() as B_TextPart;
			if (next && next.isCoalescable()) {
				let edits = [
					{
						part: next,
						start: 0,
						end: next.len,
						isBefore: false
					},
					{
						part: p,
						start: 0,
						end: p.len,
						isBefore: false,
					},
				];
				// 	// this.setTmpSel(p,0,next,next.len);
				// 	// console.log("....edits",edits);
				this.coalesceEditRegions(edits);
				// 	// this.coalesceEditRegions(undefined,{fromSel:true});
			}
			return;
			// }
			// else if(this.part.getNext()){ // if it's only regular text right after
			// 	let p = this.part as B_TextPart;
			// 	console.log("move",p.len - this.si);
			// 	// this.moveBy(p.len - this.si,true,true); // make sure to move into next part
			// 	// this.gotoPart(p.getNext() as B_TextPart,0);
			// }
		}

		if (this.part instanceof B_TextPart) {
			let s = this.part._text;
			// this.part.text = s.substring(0, this.si) + text + s.substring(this.si);
			let beforeText = this.part.text;
			let res = this.part.setText(s.substring(0, this.si) + text + s.substring(this.si));
			if (this.part.text == beforeText) {
				console.warn("text didn't change, not moving");
				return;
			}

			let p = this.part;
			// await wait(0); // <-- note: do we really need this?
			if (TMPDEBUG) this.node = p.getNode();
			if (res?.moveAfter) this.moveBy(customMoveByAmt ?? text.length, true);
		}

		// if(this.part.parent){
		// 	this.part.parent.genLines();
		// }

		this.note?.applyAction("type");
	}

	// these are stored so they don't have to be recomputed
	dontSetLastX = false;
	lastX = 0; // for going up and down to use as last horizontal x movement reference
	
	_cx = 0;
	get cx() {
		let editor = this.note?.getEditor();
		let er = editor?.getBoundingClientRect();
		return (er?.x ?? 0) + this.x.value;
	}
	_cy = 0;
	get cy() {
		let editor = this.note?.getEditor();
		let er = editor?.getBoundingClientRect();
		return (er?.y ?? 0) + this.y.value;
	}
	x = ref(0);
	y = ref(0);
	_si = 0;
	get si() {
		return this._si;
	}
	set si(v: number) {
		this._si = v;
		// if(this.part && this.part instanceof B_TextPart){
		// 	if(this.part.isEmpty()){
		// 		this._si = 0;
		// 	}
		// }
	}
	// partlen(){
	// 	if(this.part && this.part instanceof B_TextPart) return this.part.text.length;
	// 	return 0;
	// }
	// cw = 0;
	ch = 0;
	fontSize = ref("10px");

	// current part
	// part?: Block<any>;
	part?: B_TextPart;
	// span?:HTMLSpanElement;
	// node?: Node;

	get node() {
		return (this.part as B_TextPart)?.getNode();
	}
	set node(v: Node | ChildNode | undefined) {
		// no longer can set node...
		if (v) {
			this.part = this.note?.getPartByNode(v);
		}
	}

	getNode() {
		if (this.part instanceof B_TextPart) return this.part.getNode();
	}

	// updatePos will set this to true and then updatePos will only need to run once per frame no matter what (in the future)
	// needsUpdate = false;

	// update position based on data
	update() {

	}

	/**
	 * Because if it's in the same spot then it won't auto scroll
	 */
	forceAutoScroll = false;

	_updatePosFlag = ref(false);

	_lastPosX = -1;
	_lastPosY = -1;
	_setPos(x: number, y: number, fontSize: number) {
		let editor = this.note?.getEditor();
		if (!editor) return;
		let editorRect = editor.getBoundingClientRect();

		// this.cx = x;
		// this.cy = y;
		// this.cw = editorRect.width;
		this.ch = fontSize; // client width and height of the current location

		let dontAutoScroll = this.dontAutoScroll;

		// console.warn("...set pos:",x,y,editorRect.x,editorRect.y);

		this.x.value = x - editorRect.x;
		this.y.value = y - editorRect.y;
		this.fontSize.value = `${fontSize}px`;

		// auto scroll page when dragging... -- not anymore, this is only for clicking, focusing, and double click to select
		// let tol = 60; // 40
		let tol = fontSize * 1.5 + 2;
		if (this.dragging) tol = 70;// Math.min(fontSize*3+2,70);
		let my = y + fontSize / 2;
		// let gs = useGlobalStore();
		// gs.testPoints.push({
		// 	x:x - editorRect.x,
		// 	y:y+fontSize/2 - editorRect.y,
		// 	w:10,
		// 	h:10
		// });
		// console.log(my);

		// DEBUG
		// console.log("place cursor",x,my);
		// useGlobalStore().testPoints.push({
		// 	x:x-editorRect.x,
		// 	y:y-editorRect.y,
		// 	w:10,
		// 	h:fontSize,
		// 	color:"blue"
		// });

		// setTimeout(()=>{

		// let x2 = Math.floor(this.cx);
		// let y2 = Math.floor(this.cy);
		// let x3 = Math.floor(x);
		// let y3 = Math.floor(y);
		// if(x2 != x3 || y2 != y3) return;

		if(x == this._lastPosX && y == this._lastPosY){ // <-- movement didn't happen, so don't autoscroll -- this isn't fullproof but hopefully good enough bc it only affects scrolling -- fixes issues where clicking on things outside the editor itself but scrolled away would auto scroll it back to the caret loc
			dontAutoScroll = true;
		}
		this._lastPosX = x;
		this._lastPosY = y;

		if (!dontAutoScroll || this.forceAutoScroll) {
			// let mode = "smooth";

			let top = this.note?.getScrollTopEdge() ?? 0;
			let bottom = this.note?.getScrollBottomEdge() ?? innerHeight;
			
			let mode:ScrollBehavior = "instant";
			if(this.dragging) mode = "smooth"; // <-- fixes issue where it's better to be smooth while dragging so it isn't too fast but it's better to be instant for something like moveToStart or moveToEnd() or triple clicking
			if (my < top + tol) {
				// console.warn("[2] scrollby [up] - ",this.node);
				let amt = (top + tol) - my;
				this.note?.scrollBy({
					left: 0,
					top: -amt,
					behavior: mode
				});
			}
			else if (my >= bottom - tol) {
				// console.warn("[2] scrollby [down] - ",this.node);
				// useGlobalStore().testPoints.push({
				// 	x:x - editorRect.x,
				// 	y:my - editorRect.y,
				// 	h:fontSize,w:20
				// });
				let amt = my - (bottom - tol);
				this.note?.scrollBy({
					left: 0,
					top: amt,
					behavior: mode
				});
			}
		}
		// },0);

		if(!this.dontSetLastX){
			this.lastX = x;
			// DEBUG
			// let er = this.note?.getEditor().getBoundingClientRect();
			// useGlobalStore().testPoints.push({
			// 	x:x - er!.x,
			// 	y:y - er!.y,
			// 	w:10,h:10,
			// 	color:"dodgerblue"
			// });
		}

		// FOR TRIGGERING CUSTOM REACTIVITY
		this._updatePosFlag.value = true;
		this._updatePosFlag.value = false;


		// to be a little more safe

		// let r = this.getCurRange();
		// if(r){
		// 	this.node = r.startContainer;
		// 	this.si = r.startOffset;
		// }

		// old:
		// console.log("SET:",{
		// 	x:this.x.value,
		// 	y:this.y.value,
		// 	fontSize:this.fontSize.value,
		// });
	}

	// regainSel(){
	// 	let node = this.node;
	// 	if(!node) return;
	// 	let sel = getSelection()!;
	// 	sel.removeAllRanges();
	// 	let r = document.createRange();
	// 	r.setStart(node,this.si);
	// 	r.setEnd(node,this.si);
	// 	sel.addRange(r);
	// }

	/**
	 * Returns false if the caret didn't move at all
	 */
	validateMoveBy(amt: number, noFlip = false, absolute = false) {
		let part = this.part;
		let si = this.si;
		this.moveBy(amt, noFlip, absolute);
		return (this.part != part || this.si != si);
	}
	async moveByWord(dir=1,select=false,backspace=0){
		if (!this.node) return;
		if (!this.part) return;
		if(!this.part.parent) return;

		this.moveSelStart(select);
		let end = ()=>{
			this.moveSelEnd(select);
		};

		// 

		let str = "";
		let i = 0;
		let foundThis = false;
		let parts = this.part.parent.getChildren() as B_TextPart[];
		
		for(const p of parts){
			let t = p.text;
			str += t;
			if(this.part == p){
				foundThis = true;
				i += this.si;
			}
			else if(!foundThis) i += t.length;
		}
		// console.log(`[${str}]`,`[${str.substring(i-1,i+1)}]`); // DEBUG

		// this.moveBy(5*dir,undefined,undefined,select);

		// 

		// let abc = "abcdefghijklmnopqrstuvwxyz";
		// let sep = " \n\t";
		let getCharType = (c:string|undefined)=>{
			if(!c) return -1;
			c = c.toLowerCase();
			if(c.trim() == "") return 1; // white space
			if(c.match(/\p{P}/u)) return 2; // punctuation
			return 0; // anything else

			// if(abc.includes(c)) return 0; // alpha
			// return 1; // other
			// asdjkl235235__23jkl
		};

		let cnt = 0;
		i += dir; // doesn't matter what the one right beside is so it's skipped at the start
		cnt++;
		
		if(dir == -1){
			i--; // for going left we want to test left edge so we have to move left by one
		}
		let c1 = str[i];
		let startType = getCharType(c1);
		// console.log("start type",c1,startType,i)
		i += dir;
		cnt++;
		// console.log("pre count",cnt);
		for(let j = i; j >= 0 && j < str.length; j += dir){
			let c = str[j];
			let type = getCharType(c);
			// console.log("...test",c,type,j);
			if(type != startType){
				break;
			}
			cnt++;
		}

		// console.log("cnt",cnt,dir,this.si,this.part.len-this.si,dir == -1 && cnt > this.si,this.part.getPrevious());

		let absolute = true;
		if(dir == -1 && cnt > this.si && !this.part.getPrevious()){
			console.warn("left");
			cnt = 1;
			absolute = false; // want to consume a line flip as one movement in these cases
		}
		else if(dir == 1 && cnt > this.part.len-this.si && !this.part.getNext()){
			cnt = 1;
			absolute = false;
		}

		// 

		// let remain = 10;
		let remain = cnt;
		// console.log("remain",remain);
		// if(backspace == 1){ // vvv - backspace by word
		// 	cursor.part?.backspace(remain,false,false);
		// }
		// else if(backspace == 2){ // vvv - delete by word
		// 	cursor.part?.backspace(remain,true,false);
		// }
		// vvv - regular movement by word
		let startPart = this.part;
		let startSi = this.si;
		// if(backspace != 0){
		// 	let startPart = this.part;
		// 	let startSi = this.si;
		// }
		while(remain > 0){
			if(dir == 1 ? (this.si == this.part.len) : (this.si <= 1)){
				remain--;
				// this.moveBy(dir,true,false);
				this.moveBy(dir,true,absolute,select);
			}
			else if(dir == 1){
				let amt = Math.min(remain,this.part.len - this.si);
				remain -= amt;
				this.si += amt;
			}
			else{
				let amt = Math.min(remain,this.si-1);
				remain -= amt;
				this.si -= amt;
			}
		}
		this.moveToCursor();

		if(backspace != 0){
			this.startPart = startPart;
			this.startSi = startSi;
			this.saveSel();
			await this.backspaceSel(); // i'm not sure if this await here is actually truly needed or not
		}
		
		// 

		end();
	}
	moveBy(amt: number, noFlip = false, absolute = false, select=false) {
		if (!this.node) return;
		if (!this.part) return;
		// console.log("...move by",amt,noFlip,absolute); // -- DEBUG

		this.moveSelStart(select);
		let end = ()=>{
			this.moveSelEnd(select);
		};

		let onlyOneSide: "left" | "right" | undefined = undefined;

		if (!noFlip && this.isEndOfSubLine() && amt > 0) {
			this.flipEquivalentLinePos();
		}
		else if (!noFlip && this.isStartOfSubLine() && amt < 0) {
			this.flipEquivalentLinePos();
		}
		else {
			if (amt > 0) {
				// let next = this.part?.getNext();
				// console.log("NEXT: ",next);
				// if(!next){
				// 	console.log("...",this.part?.parent?.getNext());
				// }

				for (let i = 0; i < amt; i++) {
					if (!this.node){
						end();
						return;
					}
					let startPos = getPos(this.node, this.si)!;
					this.si++;

					// TEST (new2)
					if (this.node.textContent && this.node.textContent[this.si - 1] == zws) {
						// console.warn("offset ++ [1]"); // -- DEBUG
						this.si++; // <-- new2
					}

					// if(this.si > this.node.textContent!.length){
					if (this.si > (this.part as B_TextPart).len) {
						let nextPart = this.findNextPart(1);
						// console.log("Next part:",nextPart); // -- DEBUG

						let nextNode = (nextPart as B_TextPart)?.getNode();
						if (nextPart && nextPart instanceof B_TextPart && nextNode) {
							let prev = nextPart.getPrevious();
							if (isValidTextPart(prev) && prev instanceof B_TextPart) {
								// let prevRects = prev.span?.getClientRects();
								// if(prevRects?.item(prevRects?.length-1)?.top ?? 0 < (nextPart.span?.getClientRects().item(0)?.top ?? 0)){
								// 	this.si = 0;
								// }
								// else this.si = 1;

								let newPos = getPos(nextNode, 0)!;
								if (newPos.y > startPos.y && !absolute) {
									// console.warn("FLIP??? [0]",startPos.y,newPos.y);
									onlyOneSide = "right"; // <-- not sure if this is necessary but it works so i'll keep it for now
									this.si = 0;
								}
								else this.si = 1; // ORIGINAL BEHAVIOR
							}
							else {
								// went to a brand new block so start at 0, unless moving absolutely
								this.si = (absolute ? 1 : 0);
							}
							if (TMPDEBUG) this.node = nextPart.getNode();
							this.part = nextPart; // MIGHT NOT BE NEEDED BUT JUST IN CASE - bc part gets set in moveToCursor
						}
					}
				}
			}
			else if (amt < 0) {
				// console.log("PREV: ",this.part?.getPrevious());

				for (let i = 0; i < -amt; i++) {
					if (!this.node){
						end();
						return;
					}
					let startPos = getPos(this.node, this.si)!;
					this.si--;

					// TEST (new2)
					if (this.node.textContent && this.node.textContent[this.si - 1] == zws) {
						// console.warn("offset -- [1]"); // -- DEBUG
						this.si--; // <-- new2
					}

					if (this.si < 0) {
						let prevPart = this.findNextPart(-1);
						// console.log("Prev part:",prevPart); // -- DEBUG

						let prevNode = (prevPart as B_TextPart)?.getNode();
						if (prevPart && prevPart instanceof B_TextPart && prevNode) {
							if (TMPDEBUG) this.node = prevPart.getNode();
							this.part = prevPart;
							if (this.node) {
								if (!isValidTextPart(prevPart.getNext())) {
									// is new block
									this.si = prevPart.len - (absolute ? 1 : 0);
								}
								else {
									let newPos = getPos(prevNode, 0)!;
									if (newPos.y < startPos.y && absolute) {
										// console.warn("FLIP??? [0]",startPos.y,newPos.y);
										onlyOneSide = "left"; // <-- not sure if this is necessary but it works so i'll keep it for now
										this.si = prevPart.len - 1;
									}
									else this.si = prevPart.len; // ORIGINAL BEHAVIOR
								}
							}
							else this.si = 0;
						}
						else {
							this.si = 0; // fixes issue of getting stuck when pressing left at farthest top left position
						}
					}
				}
			}

			// TEST (new2)
			if (this.node) if (this.node.textContent && this.node.textContent[this.si - 1] == zws && (this.si >= this.node.textContent.length - 1 ? this.findNextPart(1, undefined, this.part) : true)) {
				// console.warn("offset +- [2]",this.si); // -- DEBUG
				// this.si += (amt > 0 ? 1 : -1); // <-- new2
				// this.moveBy(amt > 0 ? 1 : -1);
				if (!this.validateMoveBy(amt > 0 ? 1 : -1)){
					end();
					return; // <-- new using validateMoveBy to hopefully fix issue of max call stack exceeded when pressing right on end of multi blank shift+enter lines at the end of a note; ok nope so the additional check above with find new part actually fixes it, but there is still a double press at the end of the whole doc
				}
			}

			// -- for fixing new text parts on new shift+enter lines to not have double press
			// if(this.node.textContent && this.node.textContent[this.si-1] == "\n" && this.part?.getNext()){
			if (this.node) if (this.node.textContent && this.node.textContent[this.si - 1] == "\n" && this.node.textContent[this.si] != zws) {
				// console.warn("offset +- [3]",this.si); // -- DEBUG
				// this.si += (amt > 0 ? 1 : -1); // <-- new2
				if (!this.validateMoveBy(amt > 0 ? 1 : -1)){
					end();
					return;
				}
			}

			// 

			if (this.part instanceof B_TextPart) {
				let codePoint = this.part?.text?.charCodeAt(this.si);
				if (codePoint != null) {
					if (isHighSurrogate(codePoint)) {
						console.log("AT EMOJI START");
					}
					else if (isLowSurrogate(codePoint)) {
						console.log("AT EMOJI END");
						if (amt > 0) this.moveBy(1);
						else if (amt < 0) this.moveBy(-1);
					}
				}

				// prevent double zero-width with empty text parts
				// if(this.part.isEmpty()){
				// 	if(this.si == 1){
				// 		if(amt < 0) this.moveBy(-1);
				// 	}
				// 	else{
				// 		if(amt > 0) this.moveBy(1);
				// 	}
				// }
			}

			// 

			this.moveToCursor(undefined, {
				onlyOneSide,
				noBoundaryFix: absolute,
			});

			// this.si += amt;
			// this.moveToCursor();
		}

		end();
	}

	moveSelStart(select:boolean){
		if(this.note?.hist.running) return;
		if(!select) this.clearSel(); // <-- going to clear sel when moving the cursor -- hopefully this doesn't cause problems
		else{
			if(!this.startPart){
				this.startPart = this.part;
				this.startSi = this.si;
			}
		}
	}
	moveSelEnd(select:boolean){
		if(select && this.startPart && this.part){
			this.setTmpSel(this.startPart,this.startSi,this.part,this.si);

			if(!this.tmpSel.enabled){
				this.startPart = undefined;
				this.startSi = 0;
			}
		}
	}
	async moveByVertical(amt: number, select=false, vertMult=1) {
		let spot = this.part;
		if (!(spot instanceof B_TextPart)) return;

		this.dontSetLastX = true;

		this.moveSelStart(select);

		let end = ()=>{
			this.moveSelEnd(select);
			this.dontSetLastX = false;
		};

		let dir = amt > 0 ? 1 : -1;

		// let x = this.cx;
		let x = this.lastX; // <-- this is the target x of where to go
		let y = this.cy + (this.ch / 2 + (this.ch / 4 * dir)) * vertMult; // <-- this is new to hopefully fix the issue where you can't move down with arrow keys when a larger TB_Icon2 is on this line -- seems to fix it!!!

		let test = (v: Block<any>) => {
			if (!(v instanceof B_TextPart)) return false;
			if (!v.getNode()) return false;
			return true;
		};
		let compare = (y1: number, y2: number) => {
			let tol = 0;
			if (dir < 0) return (y2 < y1 + 1 - tol); // new line must be above this one (GOING UP)
			return (y2 > y1 + tol); // new line must be below this one (GOING DOWN)
		};

		// spot = this.findNextPart(dir,test);

		let lastPart = spot;
		let lastNode = lastPart.getNode();
		let lastSi = this.si;

		// let nodes:string[] = [];

		// const gs = useGlobalStore();
		// const editorRect = this.note?.getEditor().getBoundingClientRect();

		while (spot && (spot instanceof B_TextPart) && spot.span) {
			// let rects = spot.span.getClientRects();
			let rects = this.getClientRects(spot.span);
			// for(const r of rects){
			// 	gs.testPoints.push({
			// 		x:r.x - editorRect!.x,
			// 		y:r.y - editorRect!.y,
			// 		w:r.width,
			// 		h:r.height,
			// 		color:"blue"
			// 	});
			// }
			// let rects = this.getClientRects(spot.getElm() ?? spot.getSpan()); // <-- abanding this method for now since it doesn't seem to work fully without additional things
			// console.log("RECTS:",rects.length,spot.getElm() ?? spot.getSpan());

			let oy = this.scrollY;
			for (let i = (dir > 0 ? 0 : rects.length - 1); (dir > 0 ? (i < rects.length) : (i >= 0)); i += dir) {
				let r = rects[i];
				let offY = this.scrollY - oy;

				// console.log("---compare:",y,r.y);
				if (compare(y, (dir > 0 ? (r.y - offY) : (r.y - offY) + r.height))) {

					// gs.testPoints.push({
					// 	x:r.x - editorRect!.x,
					// 	y:r.y - editorRect!.y,
					// 	w:r.width,
					// 	h:r.height,
					// 	color:"blue"
					// });
					// gs.testPoints.push({
					// 	x:x - editorRect!.x,
					// 	y:y - editorRect!.y
					// });

					// console.warn("FOUND [0]:",spot);

					let pos = await placeCursorAt(x, (
						dir > 0 ? r.y + 1 - offY
							: r.y + r.height - 1 - offY
					));
					// gs.testPoints.push({
					// 	x:x - editorRect!.x,
					// 	y:(dir > 0 ? r.y + 1 : r.y + r.height - 1) - editorRect!.y,
					// });

					let newNode = pos?.offsetNode;
					let useNewNode = false;
					let res = this.getCorrectNewNode(this.note?.getPartByNode(newNode), newNode, pos?.offset ?? 0);
					if (res) {
						if (newNode != res.newNode) {
							useNewNode = true;
							// console.warn("found different",newNode,res.newNode,lastPart.getNode());
							// if (res.newNode == lastPart.getNode()) continue; // skip if it's the same spot as started (but only if it's using a new node bc otherwise we couldn't up/down within the same node)
							if (res.newPart == lastPart) continue; // skip if it's the same spot as started (but only if it's using a new node bc otherwise we couldn't up/down within the same node)
						}
						newNode = res.newNode;
					}
					// console.log("new node",newNode,useNewNode,pos,dir);

					// vvv - NOTE: not sure if this is needed or not, but hard to compute with newer system
					// if (newNode != spot.getNode()) {
					// 	// console.warn("no hit",spot);
					// 	continue; // we didn't get a hit (within the x)
					// }

					// if(pos && !nodes.includes(r.x+"_"+r.y)){
					// if (pos && newNode != lastNode) { // <-- not perfect yet
					if (pos && (res?.newPart?.pid != lastPart.pid || res.newSi != lastSi)) { // <-- crazy wasn't careful here and pressing down caused over 4000 errors to be printed
						// console.warn("---GO:",pos,pos.offsetNode,this.node,y,r.y);
						// this.gotoPos(pos);
						// console.log("GO TO:",useNewNode,res?.newNode,spot.getNode());
						if (useNewNode && res?.newPart && res.newPart instanceof TB_Text) this.gotoPart(res.newPart, res.newSi);
						else this.gotoPos(pos);
						end();
						return;
					}
					else {
						console.warn("there was no location...");
					}

					// nodes.push(r.x+"_"+r.y);
				}
			}

			// console.log("...looking for next",spot.text);


			let lastSpot: B_TextPart = spot;
			this.part = spot;
			if (TMPDEBUG) this.node = spot.getNode();
			spot = this.findNextPart(dir, test) as B_TextPart;
			if (lastSpot == spot) {
				console.warn("...next was the same as this...", this.findNextPart(dir, test));
				break;
			}
			// console.log(":NEXT SPOT:",spot);
			// break;
		}

		// let finalTest = this.findNextPart(dir,test,lastPart) as B_TextPart;
		// if(finalTest && finalTest != lastPart){
		// 	let pos = await placeCursorAt(x, (
		// 		dir > 0 ? r.y + 1 - offY
		// 			: r.y + r.height - 1 - offY
		// 	));
		// 	this.gotoPart(finalTest,);
		// 	end();
		// 	return;
		// }

		this.part = lastPart;
		this.si = lastSi;
		if (TMPDEBUG) this.node = lastPart?.getNode();
		console.error("found nothing");
		this.moveToCursor(); // <-- fixes press up on first line when there is an icon the caret gets placed in the wrong spot but only visually

		end();
	}
	async moveByVertical_og(amt: number) {
		let dir = amt > 0 ? 1 : -1;
		let maxXTolerance = 10;
		for (let i = 0; i < Math.abs(amt); i++) {
			// console.warn("----TEST",this.cy,this.ch,this.cx,this.cy);
			let pos = (
				dir < 0 ? await placeCursorAt(this.cx, this.cy - 3) // test slightly above the current line to see if there's a previous wrapped line
					: await placeCursorAt(this.cx, this.cy + this.ch + 3)
			);
			let r = pos?.getClientRect();
			// this._setPos(r?.x,r?.y);
			// continue;
			// if(pos && Math.abs((r?.x ?? 0) - this.cx) < maxXTolerance && Math.abs((r?.y ?? 0) - this.cy) > 3){
			console.warn("---------", r?.y, this.cy);
			if (pos && (pos.offsetNode != this.node || pos.offset != this.si) && (
				dir < 0 ? ((r?.y ?? 0) <= this.cy)
					: ((r?.y ?? 0) >= this.cy)
			)) {
				let pid = pos?.offsetNode?.parentElement?.parentElement?.getAttribute("pid");
				if (pid) {
					console.warn("PID: ", pid, pos.offsetNode.parentElement);
					console.log("[1]");
					this.gotoPos(pos);
					continue;
				}
			}

			// if not, then get the last text part and try to put the cursor in the middle of it (based on current cx)
			let nextPart = this.findNextPart(dir, v => {
				if (!(v instanceof B_TextPart)) return false;
				if (!v.getNode()) return false;

				let pos = (
					dir < 0 ? v.getFirstPos() // compare to starting point for going up
						: v.getLastPos()
				);
				if (pos?.rect) {
					// console.log("COMPARE",toRaw(v),pos.top,this.cy); // DEBUG
					// if(dir < 0){
					if (Math.abs(pos.rect.top - this.cy) > 3 && (
						dir < 0 ? ((pos.rect.y ?? 0) <= this.cy)
							: ((pos.rect.y ?? 0) >= this.cy)
					)) {
						return true;
					}
					// }
					// else{
					// 	if(Math.abs(pos.bottom - this.cy) > 3){
					// 		return true;
					// 	}
					// }
				}

				return false;
			}) as B_TextPart | undefined;
			if (nextPart && nextPart.span) {
				console.log("...", nextPart.span, nextPart.getFirstPos());
				let lastPlace = (
					dir < 0 ? nextPart.getLastPos()
						: nextPart.getFirstPos()
				);
				if (lastPlace?.rect) {
					pos = await placeCursorAt(this.cx, (
						dir < 0 ? (lastPlace.rect.bottom - 3)
							: (lastPlace.rect.top + 3)
					));
					// this._setPos(this.cx,lastPlace.rect.top + 3,20);
					// continue;
					if (pos) {
						console.log("[2]", pos.offsetNode, pos.offset, nextPart.getNode(), nextPart.len);
						this.gotoPos(pos);
						// console.log("[2]",lastPlace.node,lastPlace.offset,nextPart.span.childNodes[0],nextPart.text.length);
						// this.goto(lastPlace.node,lastPlace.offset);
						continue;
					}
				}

				// if still not, then go to last offset in last child (or for down go to first, first child then run end)
				console.log("[3]");
				if (dir < 0) this.goto(nextPart.getNode(), nextPart.len);
				else this.goto(nextPart.getNode(), 0);
			}
		}
	}

	fixCrossNote(note?: Note) {
		if (note?.noteId != this.note?.noteId) {
			// this.note = note; // <-- hopefully this is okay here
			if(note) this.attachToNote(note); // <-- same thing except it has validation no
			else this.note = undefined;
		}
	}
	gotoPos(pos: CaretPosition) {
		if (!this.note?.getEditor().contains(pos.offsetNode)) return;

		if (TMPDEBUG) this.node = pos.offsetNode;
		this.si = pos.offset;
		this.part = this.note?.getPartByNode(pos.offsetNode); // to fix applying formatting in reverse selection dir causing caret to get stuck (part wasn't being set)
		this.moveToCursor();
	}
	goto(node: Node | undefined, offset: number) {
		if (!node) return;
		if (!this.note?.getEditor().contains(node)) return;

		if (TMPDEBUG) this.node = node;
		this.si = offset;
		this.part = this.note?.getPartByNode(node); // to fix applying formatting in reverse selection dir causing caret to get stuck (part wasn't being set)
		this.moveToCursor();
	}
	gotoPart(part: B_TextPart | undefined, offset: number) {
		this.fixCrossNote(part?.note);

		if (!part) return;
		if (offset < 0) offset = 0;
		if (offset > part.len) offset = part.len; // <-- clamping, for some reason you can't go left in table cells now!! insane! this should hopefully fix weird issues like that now

		// if(!this.part?.getSpan()){
		// 	let dif = comparePaths(part?.getPath(),this.part!.getPath());
		// 	console.log("DIF",dif);
		// }
		
		this.part = part;
		this.si = offset;
		if (TMPDEBUG) this.node = part.getNode();
		this.moveToCursor();

		// let n = part.getNode();
		// if(!n) return; // new: <-- maybe this isn't needed now?

		// this.part = part;
		// this.goto(n, offset);
	}

	findNextPart(dir: number, customTest?: (v: Block<any>) => boolean, from?: B_TextPart) {
		let verbose = useVerbose;
		// verbose = true;

		let startPart = this.part;
		let startSi = this.si;
		if (!startPart) return;

		let returnCursor = () => {
			this.gotoPart(startPart, startSi);
		};
		// 

		if (from) {
			this.part = from;
			this.goto(from.getNode(), 1);
		}

		let test = (v: Block<any>) => {
			// if(!(v instanceof B_TextPart)) return false;
			
			if (done.includes(v)) {
				if (verbose) console.log("skip", toRaw(v), v.getElm());
				return false;
			}
			let isValid = (v instanceof B_TextPart);
			// let isValid = (v instanceof TB_Text); // NOTE: now only going to have TB_Text and decendants be able to display text, other like TB_Icon will not be able to be caret'd into
			let skip = false;

			if (isValid) {
				if (customTest) if (!customTest(v)) {
					isValid = false;
					skip = true;
				}
			}

			// if(!isInst ? true : (isInst && tmpIsTextPart(v) && v.span)) done.push(v);
			if (!skip) done.push(v);

			if (verbose) console.log("TEST: ", toRaw(v));
			return isValid;
			// return (v instanceof TB_Text);
		};

		let getFirstChild = (dir > 0 ? "getFirstChild" : "getLastChild") as "getFirstChild" | "getLastChild";
		let getNext = (dir > 0 ? "getNext" : "getPrevious") as "getNext" | "getPrevious";

		let curBlock = this.part;
		if (!curBlock) return;

		let done: Block<any>[] = [curBlock];

		let final: Block<any> | undefined;

		let advance = (block?: Block<any>) => {
			if (final) {
				if (verbose) console.log("...already final...", toRaw(block));
				return;
			}

			if (verbose) console.log("advance", toRaw(block), block?.getElm());

			if (!block) return;

			if (block != this.part) {
				if (done.includes(block)) {
					if (verbose) console.log("...little skip");
					return;
				}
			}

			// if(block instanceof B_HR){
			// 	advance(block[dir < 0 ? "getPrevious" : "getNext"]());
			// 	return;
			// }

			// thought this might work... but it didn't
			// if(!(block instanceof B_TextPart) && !block.getChildrenLength()){
			// 	return;
			// }

			if (test(block) && tmpIsTextPart(block)) {
				if (verbose) console.log("....testing???", block);
				if (!block.span) {
					if (verbose) console.log("...SKIP [1]");
					advance(block[getNext]());
					return;
				}
				if (block.span?.checkVisibility()) {
					if (verbose) console.warn("FOUND! [1]", toRaw(block));
					final = block;
					return;
				}
			}

			if (block != this.part) {
				done.push(block);
			}

			if(!(block instanceof B_TextPart) && block.getChildrenLength() == 0){
				if(verbose) console.warn("advancing next",block.getElm(),block[getNext]()?.getElm());
				advance(block[getNext]());
			}
			else advance(block[getFirstChild]());

			let next = block[getNext]();
			if (!next) {
				let newParent = block.parent;
				let next2:Block<any>|undefined = undefined;
				next2 = (
					dir > 0 ? newParent?.getNext()?.getChildrenLength() != 0 ? newParent?.getNext()?.getFirstChild() : newParent.getNext() : // <-- changes these to use just getNext() when it has no children fixed the problem where you couldn't move the cursor over HR boundaries
						newParent?.getPrevious()?.getChildrenLength() != 0 ? newParent?.getPrevious()?.getLastChild() : newParent.getPrevious()
				);
				// console.log("NEXT2",next2);
				// if(!next2){
				// 	next2 = newParent?.getChildren()[newParent.getChildIndex(block)+1];
				// 	console.log("NEXT2 [2]",next2,newParent?.getChildIndex(block),newParent);
				// }
				while (!next2 && newParent) {
					// while((!next2 || next2 == block) && newParent){
					if (verbose) console.log("while...");
					newParent = newParent?.parent;
					// if(newParent?.getChildrenLength() == 0){
					// 	next2 = (
					// 		dir > 0 ? newParent.getPrevious() :
					// 			newParent.getNext()
					// 	);
					// } else
					next2 = (
						dir > 0 ? newParent?.getNext()?.getFirstChild() :
							newParent?.getPrevious()?.getLastChild()
					);
				}
				// if(block == next2){ // <-- not sure if we should actually include this or not
				// 	console.error("caught double, not advancing",block,next2);
				// 	return;
				// }
				if (next2) advance(next2);
				return;
			}

			// if next...
			if (test(next) && tmpIsTextPart(next)) {
				if (!next.span) {
					if (verbose) console.log("...SKIP [2]");
					advance(next[getNext]());
					return;
				}
				if (next?.span?.checkVisibility()) {
					if (verbose) console.warn("FOUND! [2]", toRaw(next));
					final = next;
					return;
				}

				advance(next); // NEW (MAY BE BUGGY)
			}

			// advance(next.getFirstChild());

			advance(next[getNext]()); // NEW (MAY BE BUGGY)
		};

		advance(curBlock);

		returnCursor(); // <-- return the caret to it's original location, so calling "findNextPart" won't screw up the caret position anymore (bc it needs to move it to calculate)
		return final;


		// //////

		// console.log("THIS PART:",curBlock);

		// let testLoop = (block:Block<any>|undefined)=>{
		// 	console.log("START TEST:",block);

		// 	if(!block) return;
		// 	// if(done.includes(block)) return false;
		// 	// done.push(block);
		// 	// if(test(block)) return block;
		// 	while(true){
		// 		// block = block?.getNext();
		// 		console.log("NEXT: ",block);
		// 		if(block){
		// 			if(test(block)) return block;
		// 			testLoop(block.getFirstChild());
		// 		}
		// 		block = block?.getNext();
		// 		if(!block) return;
		// 	}
		// }

		// while(true){
		// 	let valid = testLoop(curBlock);
		// 	if(valid) return valid;
		// 	curBlock = curBlock?.parent;
		// 	if(!curBlock) return;
		// }

		// ////////

		// let curPart = this.part;

		// let nextPart = curPart?.getNext();
		// if(nextPart) return nextPart;

		// // console.log("test [0]:",curPart,curPart?.parent,curPart?.parent?.getNext());

		// // console.log("test [1]:",curPart);

		// while(!curPart?.getFirstChild()){
		// 	if(curPart?.parent?.getNext()) curPart = curPart?.parent?.getNext();
		// 	else if(curPart?.parent) curPart = curPart?.parent;
		// 	// console.log("while [1]:",curPart);
		// 	if(!curPart) return;
		// }

		// // console.log("test [2]:",curPart);

		// while(curPart && !(curPart instanceof B_TextPart)){
		// 	curPart = curPart?.getFirstChild();
		// 	// console.log("while [2]:",curPart);
		// }

		// return curPart;
	}

	flipEquivalentLinePos() {
		let res = this._startEndOfLineIndex();
		if (!res) return;

		let newRect = res.rects[res.currentI];

		if (useVerbose) console.log("...choose rect:", newRect);

		this._setPos(newRect.x, newRect.y, newRect.height);

		this.note?.focusInp2();

		restartBlink(); // <-- fixed bug where moving between only equivalent line positions (start of line 2 and end of line 1) wouldn't cause the caret to become solid
	}

	_startEndOfLineIndex() {
		let r = this.getCurRange();
		if (!r) return;
		let rects = [...r.getClientRects()];
		if (rects.length != 2) return;

		if (Math.abs(rects[0].x - rects[1].x) < 2) return; // can't happen, the x values were too close together (technically to fix issue where can't move right with tab characters)

		let currentI = rects.findIndex(v => Math.abs(v.y - this.cy) < 0.5);
		currentI++;
		if (currentI >= rects.length) currentI = 0;

		return { currentI, rects }; // currentI was flipped?
	}
	isStartOfSubLine() {
		let res = this._startEndOfLineIndex();
		return (res?.currentI == 0);
	}
	isEndOfSubLine() {
		let res = this._startEndOfLineIndex();
		return (res?.currentI == 1);
	}

	isStartOfBlock(){
		return (this.si == 0 && !this.part?.getPrevious());
	}
	isEndOfBlock(){
		if(!this.part) return false;
		return (this.si == this.part.len && !this.part.getNext());
	}

	getCurRange() {
		if (!this.node) return;
		let r = document.createRange();
		r.setStart(this.node, this.si);
		r.collapse(true);
		return r;
	}

	setSelPos(node: Node | undefined, offset: number) {
		if (!node) return;
		this.si = offset;

		let sel = getSelection()!;
		sel.removeAllRanges();
		let r = document.createRange();
		// console.log("SET!",this.si,(this.part as TB_Text)?.text,this.node?.textContent);
		r.setStart(node, this.si);
		r.collapse(true);
		sel.addRange(r);
	}

	getClientRects(r3: Range | Element) {
		let rects = [...r3.getClientRects()];
		// console.log(rects);

		// console.log("PART",this.part,this.si);
		// if(!this.part) return;

		// vvv - SUPER IMPORTANT! awesome :D
		if (rects.length == 0 && this.node && this.node.textContent?.length == 0) {
			// console.warn("NEED TO GEN A RECT (NONE FOUND)",lastPart,this.part);
			console.warn("NEED TO GEN A RECT (NONE FOUND)");
			this.node.textContent = "_"; // temp add a character to calculate rect then remove it afterwards
			let rect = this.node.parentElement?.getBoundingClientRect();
			if (rect) {
				console.warn(":: found it!!!! adding...");
				rects.push(rect);
			}
			this.node.textContent = "";
		}

		return rects;
	}

	dontFocusCursor = false;
	moveToCursor(e?: MouseEvent, ops: {
		onlyOneSide?: "left" | "right";
		noBoundaryFix?: boolean;
	} = {}) {
		// console.log(":: move to cursor");
		// setTimeout(()=>{
		if (!this.node) return;

		// await this.autoCoalesce();

		// if(this.part){
		// 	if((this.part instanceof B_TextPart)){
		// 		if(this.part.text[this.si] == zws && this.si > 0){
		// 			console.warn("...move left for zws");
		// 			this.si--;
		// 		}
		// 	}
		// }

		// NOTE: was a good idea just in case but seems to not fix all the issues hmm (when deleting a bit of rich text and it gets left as an empty string)
		// if(this.si == -1 && this.part && this.part instanceof TB_Text){
		// 	let prev = this.findNextPart(-1,v=>v instanceof TB_Text) as TB_Text | undefined;
		// 	if(prev) this.gotoPart(prev,prev.text.length);
		// 	else this.gotoPart(this.part,0);
		// }

		// 
		if (!ops.noBoundaryFix && this.part) {
			if (TMPDEBUG) {
				if (this.si > this.node.textContent!.length) {
					let lastNode = this.node;
					this.si = 1;
					this.node = this.node.parentElement?.parentElement?.nextElementSibling?.children[0].childNodes[0] ?? undefined;
					if (!this.node) {
						this.node = lastNode;
						this.si = this.node.textContent?.length ?? 0;
					}
				}
				else if (this.si <= 0) {
					let lastNode = this.node;
					let lastPos = getPos(lastNode, this.si)!;

					this.node = this.node.parentElement?.parentElement?.previousElementSibling?.children[0].childNodes[0] ?? undefined;
					if (this.node) {
						this.si = this.node.textContent!.length;
						let newPos = getPos(this.node, this.si)!;
						if (newPos.y < lastPos.y) {
							// revert back, don't want to move back up a line in this case, just stay here at 0
							this.node = lastNode;
							this.si = 0;
						}
					}
					else {
						this.node = lastNode;
						this.si = 0;
					}
				}
			}
			else {
				// ----- new update to use this.part instead of this.node
				if (this.si > this.part.len) {
					// let lastNode = this.node;
					// let lastPart = this.part;
					let node = this.part.getNode()?.parentElement?.parentElement?.nextElementSibling?.children[0].childNodes[0] ?? undefined;
					let nextPart = this.note?.getPartByNode(node);
					// let nextPart = this.part.parent?.getNext()?.getFirstChild();
					// let newPart = this.note?.getPartByNode(node);
					// if (!node || !newPart) {
					if (!nextPart || !(nextPart instanceof B_TextPart)) {
						// this.node = lastNode;
						this.si = this.part.len ?? 0;
					}
					else {
						this.part = nextPart;
						this.si = 1;
					}
				}
				else if (this.si <= 0) {
					// let lastNode = this.node;
					let lastPart = this.part;
					let lastPos = getPartPos(lastPart, this.si)!;

					let node = this.node?.parentElement?.parentElement?.previousElementSibling?.children[0].childNodes[0] ?? undefined;
					let prevPart = this.note?.getPartByNode(node);
					// let prevPart = this.part.parent?.getPrevious()?.getFirstChild();
					// let prevPart = this.part.parent?.getPrevious()?.getLastChild();
					if (prevPart && prevPart instanceof B_TextPart) {
						this.part = prevPart;
						this.si = this.part.len;
						let newPos = getPartPos(this.part, this.si)!;
						if (newPos.y < lastPos.y) {
							// revert back, don't want to move back up a line in this case, just stay here at 0
							// this.node = lastNode;
							this.part = lastPart;
							this.si = 0;
						}
					}
					else {
						// this.node = lastNode;
						this.part = lastPart;
						this.si = 0;
					}
				}
			}
		}

		// this.setSelPos(this.node,this.si); // --

		// let sel = getSelection()!;
		// if(sel.rangeCount == 1){
		// let r = sel.getRangeAt(0);
		let r = document.createRange();
		// console.warn("----------starting....",this.node,this.part?.span);
		r.setStart(this.node, this.si);
		r.setEnd(this.node, this.si);

		this.si = r.startOffset;
		if (TMPDEBUG) this.node = r.startContainer;
		// this.part = this.note?.partMap.get(parseInt(this.node.parentElement?.parentElement?.getAttribute("pid") ?? "-1"));
		this.part = this.note?.getPartByNode(r.startContainer);

		let r3 = document.createRange();
		r3.setStart(r.startContainer, r.startOffset);
		r3.setEnd(r.startContainer, r.startOffset);

		let rects = this.getClientRects(r3);

		let finalRect = rects[0];
		if (rects.length == 2) {
			if (e) {
				let i = 0;
				for (const rr of rects) {
					if (e.clientY >= rr.y && e.clientY <= rr.y + rr.height) {
						finalRect = rr;
						break;
					}
					i++;
				}
			}
			else { // approximate using previous cursor x, y
				let i = 0;
				let editor = this.note?.getEditor();
				if (editor) {
					let closest = 0;
					let closestDist = 99999;
					let closestRR: DOMRect = {
						bottom: 0,
						height: 0,
						left: 0,
						right: 0,
						toJSON: () => { },
						top: 0,
						width: 0,
						x: 0,
						y: 0,
					};
					// console.log("RECTS:",[...rects]); // -- DEBUG
					if (ops.onlyOneSide) {
						closestRR = rects[ops.onlyOneSide == "left" ? 1 : 0];
					}
					else for (const rr of rects) {
						// console.log("test [2]:",this.cy,rr.y);
						// if(this.cy >= rr.y - 2 && this.cy <= rr.y + 2){
						// let dist = rr.y - this.cy;
						// let dx = rr.x - this.cx;
						let dx = rr.x - this.lastX; // <-- new -- to make it fixed to the last X column when moving up and down
						let dy = rr.y - this.cy;
						let dist = Math.sqrt(dx ** 2 + dy ** 2);
						if (dist < closestDist) {
							closest = i;
							closestDist = dist;
							closestRR = rr;
						}
						// }
						i++;
					}
					// console.log("closest:",closestRR); // -- DEBUG

					if (closestRR) {
						// console.log(":: choice [2]: ",closest,this.cy,closestRR.y,closestRR.y+closestRR.height);
						finalRect = closestRR;
					}
				}
			}
		}

		if (finalRect) {
			this._setPos(finalRect.x, finalRect.y, finalRect.height);
		}
		else {
			console.warn("No available rects found");
		}
		if (!this.dontFocusCursor) this.note?.focusInp2();

		restartBlink();

		// }
		// else{
		// 	console.warn("couldn't move, range count was: ",sel.rangeCount);
		// }

		// vvv - this fixes issue with clicking needing to refocus
		// setTimeout(() => {
		// console.log("re focus");
		// this.note?.focusInp2(); // <-- NEW NOT SURE IF THIS IS OK HERE
		// }, 0);
		// });

		// UPDATE COALESCING
		// this.autoCoalesce();
	}

	// lastAutoCoalesceF:()=>void = ()=>{};
	// lastAutoCoalesceP:Promise<void> = new Promise<void>(resolve=>resolve());
	// needsCoalesce = false;
	lastCoalesce = -99999;
	coalescing = false;
	async autoCoalesce() {
		if (this.coalescing) return;

		let dif = performance.now() - this.lastCoalesce;
		if (dif < 1000) return;

		this.coalescing = true;

		// await wait(500);
		await wait(0);

		let mode = 0;

		// if(!this.needsCoalesce) return;

		// await this.lastAutoCoalesceP;
		// this.lastAutoCoalesceP = new Promise<void>(resolve=>this.lastAutoCoalesceF = resolve)

		if (mode == 0) {
			if (!this.part) return;
			console.warn("UPDATE AUTO COALESCE");

			let part = this.part as B_TextPart;
			let si = this.si;

			let edits: Edit[] = [
				// {
				// 	part:this.part as B_TextPart,
				// 	isBefore:false,
				// 	start:0,
				// 	end:(this.part as B_TextPart).len
				// }
			];
			if (this.part.getPrevious()) edits.push({
				part: this.part.getPrevious() as B_TextPart,
				isBefore: false,
				start: 0,
				end: (this.part.getPrevious() as B_TextPart).len
			});
			if (this.part.getNext()) edits.push({
				part: this.part.getNext() as B_TextPart,
				isBefore: false,
				start: 0,
				end: (this.part.getNext() as B_TextPart).len
			});
			let { removed } = this.coalesceEditRegions(edits) ?? {};

			await wait(0);

			if (removed?.includes(part)) {
				console.warn("INCLUDED", removed);
			}
			else {
				this.gotoPart(part, si);
			}
		}
		else if (mode == 1) {
			let b0 = this.part?.getBlock();
			if (b0 && this.part) {
				let test = (b?: B_Text) => {
					if (!b) return;
					if (!(b instanceof B_Text)) return;

					let edits: Edit[] = [];
					for (const p of b.getChildren()) {
						edits.push({
							isBefore: false,
							part: p,
							start: 0,
							end: p.len
						});
					}

					this.coalesceEditRegions(edits);
				};
				test(this.findNextPart(-1, v => v.parent != b0, this.part as B_TextPart) as B_Text);
				test(this.findNextPart(1, v => v.parent != b0, this.part as B_TextPart) as B_Text);
				// test(b0.getNext());
			}
		}

		this.lastCoalesce = performance.now();
		this.coalescing = false;

		// await wait(500);

		// this.lastAutoCoalesceF();
	}

	async moveToStart(select=false){
		this.moveSelStart(select);
		let end = ()=>{
			this.moveSelEnd(select);
		};

		let first = this.getFirstPart();
		if(first){
			this.gotoPart(first,0);
		}

		end();
	}
	async moveToEnd(select=false){
		this.moveSelStart(select);
		let end = ()=>{
			this.moveSelEnd(select);
		};

		let last = this.getLastPart();
		if(last){
			this.gotoPart(last,last.len);
		}

		end();
	}

	async home(select=false) {
		// console.log(":: cursor home");
		// this.clearSel();
		this.moveSelStart(select);
		let end = ()=>{
			this.moveSelEnd(select);
		};

		let block = this.getElmCurBlock();
		// console.log("block:",block); // -- DEBUG
		if (!block){
			end();
			return;
		}
		let rect = block!.getBoundingClientRect();

		// console.log("POS:",rect.x,this.cy);

		let pos = await placeCursorAt(rect.x + 1, this.cy + 10);

		if (pos) {
			// console.log("POS [2]: ",pos.offsetNode.textContent,pos.offset);

			if (TMPDEBUG) this.node = pos.offsetNode;
			this.part = this.note?.getPartByNode(pos.offsetNode);
			this.si = pos.offset;

			this.moveToCursor(undefined, { onlyOneSide: "left" });
		}

		end();
	}
	async end(select=false) {
		// this.clearSel();
		this.moveSelStart(select);
		let end = ()=>{
			this.moveSelEnd(select);
		};

		let block = this.getElmCurBlock();
		if (!block){
			end();
			return;
		}
		let rect = block!.getBoundingClientRect();

		let pos = await placeCursorAt(rect.x + rect.width - 1, this.cy + 10);
		console.log("end pos", pos);

		let part = this.note?.getPartByNode(pos?.offsetNode);

		if (pos && part) {
			// this.part = part;
			// this.node = pos.offsetNode;
			// this.si = pos.offset;
			// this.setPosByPart(part,pos.offset);

			// vvv - NOTE: this system is taken from TestEditor.vue so that when pressing end it goes into the same place, it worked basically flawlessly but if the line ended with TB_Icon2 it would jump to the next line

			let newPart = part as B_TextPart | undefined;
			let newNode = pos.offsetNode as Node | undefined; // <-- NOTE: for TB_Icon2 offsetNode in this case is the span with pid on it, this must go into getCorrectNewNode() or else it won't work
			let newSi = pos.offset;

			let res = this.getCorrectNewNode(newPart, newNode, newSi);
			if (res) {
				newPart = res.newPart;
				newNode = res.newNode;
				newSi = res.newSi;
			}

			if (newPart) this.setPosByPart(newPart, newSi);

			this.moveToCursor({
				clientX: rect.x + rect.width - 1,
				clientY: this.cy + 10
			} as any);
			// this.moveToCursor(undefined, { onlyOneSide: "right" });
		}

		end();
	}
	setPosByPart(part: B_TextPart, si: number) {
		this.part = part;
		if (TMPDEBUG) this.node = part.getNode();
		this.si = si;
	}

	// 
	getElmCurBlock() {
		return this.node?.parentElement?.parentElement?.parentElement;
		// return this.part?.getBlock().;
	}

	updateSelFlag = ref(false);
	flagUpdateSel() {
		this.updateSelFlag.value = true;
	}

	_updateExplorerFilesFlag = ref(false);
	updateExplorerFiles(){
		this._updateExplorerFilesFlag.value = true;
	}


	// 
	async applyTextFormatting(w: (p: TB_Text, first: TB_Text) => void) {
		let first:TB_Text;
		await this.applyFormatting(p => {
			if (!(p instanceof TB_Text)) return false;
			if(!first) first = p;
			return w(p,first);
		});
	}
	async applyTextFormatting2(props:Exclude<(keyof typeof TB_Text.FORMAT),"color"|"bg"|"size">[]){
		let map:Record<(keyof typeof TB_Text.FORMAT),number> = {
			color:0,
			bg:0,
			bold:0,
			highlight:0,
			italic:0,
			strikethrough:0,
			underline:0,
			wavyUnderlineTest:0,
			size:0,
		};

		for(const k of props){
			map[k] = 1;
		}
		
		await this.applyFormatting((p)=>{
			if(!(p instanceof TB_Text)) return false;
			for(const k of props){
				console.log("apply",k,(map[k] === 1));
				p.format[k] = (map[k] === 1);
			}
		},edits=>{
			console.log('edits',edits);
			
			let first = edits[0];
			if(!first) return;
			if(!(first.part instanceof TB_Text)) return;

			let f = first.part.format;

			for(const k of props){
				// const k = p as keyof typeof TB_Text.FORMAT;
				// if(map[k] === 0) continue; // skip the zero ones
				if(f[k]) map[k] = -1; // if it's true already then flip it to remove instead of add
			}

			console.log("map",map);
			
			// for(const e of edits){
			// 	if(!(e.part instanceof TB_Text)) continue;
			// 	let f = e.part.format;
			// }
		});
	}
	async applyFormatting(w: (p: B_TextPart) => void, testEdits?:(edits:Edit[])=>void, ops:{dontExpand?:boolean}={}) {
		let sel = getSelection();
		if (!sel?.rangeCount) return;
		// 

		let { edits, final, reversed, start, end } = this.getEditRegions() ?? {};
		if (!edits || !final || !final.part.getNode() || !start || !end) return;

		// let finalRect = final.part.getNode() ? getPos(final.part.getNode()!, final.si)! : undefined;

		// edits = edits.filter(v=>v.part.isEditable()); // <-- NOTE: this is to make non-editable parts not get converted into straight TB_Text parts (to prevent loss of TB_Icon2 into TB_Text)
		edits = edits.filter(v => v.part.isFormattable()); // <-- i want non-text-editable things to still be formattable, maybe i need to override cloneWithText() to return back that right thing hahaha...

		if(edits && testEdits) testEdits(edits);

		// console.log("-- got edits");

		this.startHA("format_text");

		for (let i = 0; i < edits.length; i++) {
			let edit = edits[i];

			let dif = edit.end - edit.start;
			for (let j = i + 1; j < edits.length; j++) {
				let other = edits[j];
				if (other.part != edit.part) continue;

				other.start -= dif;
				other.end -= dif;
			}

			// console.warn("---------",edit.start,edit.end,`[${edit.part.text}]`); // DEBUG

			let newText = edit.part.text.substring(edit.start, edit.end);
			let keepLeft = edit.part.text.substring(0, edit.start);
			let keepRight = edit.part.text.substring(edit.end);

			// console.log("INSERT [1 A]", `[${keepLeft}]`, `[${newText}]`, `[${keepRight}]`);

			let newPart: B_TextPart | undefined;

			let keepExistingPart = false;
			if (edit.start == 0 && edit.end == edit.part.len) keepExistingPart = true; // <-- NOTE: this saves text parts and keeps the original one when its text never changes instead of making a whole new one every time

			// newPart = createText(edit.part.parent!,newText);
			newPart = keepExistingPart ? undefined : edit.part.cloneWithText(newText);
			let rightPart = keepRight.length != 0 ? edit.part.cloneWithText(keepRight) : undefined;
			if (newPart) edit.part.parent!.addAfter(edit.part, newPart);
			if (rightPart) edit.part.parent?.addAfter(newPart ?? edit.part, rightPart);
			if (!keepExistingPart) edit.part.setText(keepLeft);

			let oldPart = edit.part;
			// wait(0).then(()=>{
			let n = oldPart;
			// let n2 = newPart?.getNode();
			// await wait(0);
			let n2 = keepExistingPart ? n : newPart;
			newPart = n2; // <-- maybe this will solve some bugs?

			// console.log(n, n2, this.tmpSel.startPart?.pid, this.tmpSel.endPart?.pid);
			if (!n2) {
				console.warn("NO N2!!!");
			}
			// if (n.pid == this.tmpSel.startPart?.pid) {
			if (n.pid == start.part?.pid) {
				// console.log(":: replace start sel node"); // DEBUG
				if (!this.tmpSel.reverse) {
					this.startPart = n2;
					this.startSi = 0;
					this.tmpSel.startPart = n2;
					// this.tmpSel.startNode = n2?.getNode();
					this.tmpSel.startI = 0;
				}
				else {
					this.part = n2;
					this.si = 0;
					this.tmpSel.endPart = n2;
					this.tmpSel.endI = 0;
				}
				this.normalizeSel(); // <-- NOTE: hopefully fixes issues where it isn't normalized -- formatting in reverse with coalescing causes selection to get messed up
				this.flagUpdateSel();
			}
			// if (n.pid == this.tmpSel.endPart?.pid) {
			if (n.pid == end.part?.pid) {
				// console.log(":: replace end sel node"); // DEBUG
				if (!this.tmpSel.reverse) {
					this.part = n2;
					this.si = n2?.len ?? 0;
					this.tmpSel.endPart = n2;
					// this.tmpSel.endNode = n2?.getNode();
					this.tmpSel.endI = newPart?.len ?? 0;
				}
				else {
					this.startPart = n2;
					this.startSi = n2?.len ?? 0;
					this.tmpSel.startPart = n2;
					this.tmpSel.startI = newPart?.len ?? 0;
				}
				this.normalizeSel();
				this.flagUpdateSel();
			}
			// });

			if (newPart) {
				w(newPart);

				edit.part = newPart;
				edit.start = 0;
				edit.end = newPart.len;

				newPart.addModifyChangeSync();
			}
			if (keepExistingPart) { // <-- NOTE: where the formatting actually happens, and above here too
				w(oldPart);
				oldPart.addModifyChangeSync();
			}

			if (i == edits.length - 1 && newPart) {
				// console.error("final....",this.tmpSel.startPart?.getSpan(),this.tmpSel.startI,this.tmpSel.endPart?.getSpan(),this.tmpSel.endI); // DEBUG
				await wait(0);
				// this.part = newPart;
				// this.goto(newPart.getNode(), newPart.len); // <-- i don't think these two lines are needed anymore with the new fixes from coalesce

				// if (!this.node) return;

				// console.log("...GETTING.....",this.node,this.si,newPart.getNode(),newPart.len); // DEBUG
				// let rect = getPos(this.node, this.si);

				this.dontAutoScroll = true;
				let res = this.coalesceEditRegions(undefined, {
					fromSel: true,
					expand: !ops.dontExpand
				});
				if ((res?.removed.length ?? 0) > 0 && res?.removed.includes(this.part as B_TextPart)) {
					await wait(0); // <-- NOTE: this isn't necessarily the best, but, if there were deletions during coalescing that delete/replace the current part, then we must wait to reposition -- fixes the problem where the caret gets stuck after formatting when coalescing is needed
				}
				else if (reversed) await wait(0); // need this extra delay to put the caret in the right spot only when reversed (if no coalescing was applied)
				this.dontAutoScroll = false;

				// console.log("at end....",this.updateSelFlag.value);
				// wait(500).then(()=>this.flagUpdateSel());

				// vvv - place the cursor at the final position of the selection after formatting & coalescing
				// if(finalRect){
				// 	let pos = await placeCursorAt(finalRect.x + 1, finalRect.y + 1);
				// 	if (pos) {
				// 		this.gotoPos(pos);
				// 	}
				// }


				// sel.removeAllRanges();
				// let r = document.createRange();
				// let firstEdit = edits[0];
				// let lastEdit = edits[edits.length-1];
				// if(!firstEdit || !lastEdit || !firstEdit.part.getNode() || !lastEdit.part.getNode()){
				// 	console.warn("can't coalesce, edits boundaries weren't valid",firstEdit,lastEdit,firstEdit.part.getNode(),lastEdit.part.getNode());
				// 	return;
				// }
				// r.setStart(firstEdit.part.getNode()!,firstEdit.start);
				// r.setEnd(lastEdit.part.getNode()!,lastEdit.end);
				// sel.addRange(r);

				// let newParts = this.coalesceEditRegions(undefined,{
				// 	fromSel:true,
				// 	expand:true
				// });

				// if(newParts){
				// 	await wait(500);
				// 	let lastNewPart = newParts[newParts.length-2];
				// 	if(!lastNewPart) return;
				// 	console.log("LASTNEWPART",lastNewPart,lastNewPart.span);

				// 	this.part = lastNewPart;
				// 	this.goto(lastNewPart.getNode(),lastNewPart.text.length);
				// }
			}
			else {
				this.flagUpdateSel();
			}
		}

		await wait(0);
		this.moveToCursor(); // <-- extra delay... but it makes it so the caret is in the right place if the caret's position changed from applying bold or italic

		cursor.note?.applyAction("format");

		// 

		// if(i == edits.length-1 && newPart){
		// if(lastEdit){
		// await wait(0);

		// sel.removeAllRanges();
		// let r = document.createRange();
		// let firstEdit = edits[0];
		// let lastEdit = edits[edits.length-1];
		// if(!firstEdit || !lastEdit || !firstEdit.part.getNode() || !lastEdit.part.getNode()){
		// 	console.warn("can't coalesce, edits boundaries weren't valid",firstEdit,lastEdit,firstEdit.part.getNode(),lastEdit.part.getNode());
		// 	return;
		// }
		// r.setStart(firstEdit.part.getNode()!,firstEdit.start);
		// r.setEnd(lastEdit.part.getNode()!,lastEdit.end);
		// sel.addRange(r);

		// this.coalesceEditRegions(undefined,{
		// 	fromSel:true,
		// 	expand:true
		// });
		// /////

		// await wait(0);

		// console.log("...TO END",endPart && endPart.getNode(),newPart.text.length);
		// if(lastEdit){
		// 	this.part = lastEdit.part;
		// 	this.goto(lastEdit.part.getNode(),lastEdit.part.text.length);
		// }
		// }
	}

	coalesceEditRegions(edits?: Edit[], ops: {
		fromSel?: boolean,
		expand?: boolean;
	} = {}) {
		if (ops.fromSel) {
			({ edits } = this.getEditRegions() ?? {});
		}
		if (!edits) return;
		if (edits.length == 0) return;

		let parts = edits.map(v => v.part);
		// console.warn("before parts",parts,parts.length); // DEBUG

		// let beforeStart = parts[0] as B_TextPart|undefined;
		// let beforeStartSi = 0;
		// let afterEnd = parts[parts.length-1] as B_TextPart|undefined; // <-- this is instead of rect calc bc the selection may need to be calculated off screen, if these are null they'll need to be replaced by newly created parts
		// let afterEndSi = afterEnd?.len ?? 0;
		// console.log("...............",beforeStart?.getSpan(),beforeStartSi,afterEnd?.getSpan(),afterEndSi); // DEBUG
		// 

		// INCLUDE one part left and to the right to auto coalesce
		if(ops.expand){
			let before = this.findNextPart(-1, v => {
				return v instanceof TB_Text;
			}, parts[0]);
			let after = this.findNextPart(1, v => {
				return v instanceof TB_Text;
			}, parts[parts.length - 1]);
			if (before && before instanceof TB_Text) parts.unshift(before);
			if (after && before != after && after instanceof TB_Text) parts.push(after);
		}
		// 

		// console.warn("after parts",parts); // DEBUG

		let removed: B_TextPart[] = [];

		// let startRect = this.tmpSel.enabled ? getPos(this.tmpSel[this.tmpSel.reverse ? "endPart" : "startPart"]!.getNode(),this.tmpSel[this.tmpSel.reverse ? "endI" : "startI"]) : undefined;
		// let startRect = this.tmpSel.enabled ? getPos(this.tmpSel.startPart!.getNode(),this.tmpSel.startI) : getPos(edits[0].part.getNode(),edits[0].start);
		// let endRect = this.tmpSel.enabled ? getPos(this.tmpSel.endPart!.getNode(),this.tmpSel.endI) : getPos(edits[edits.length-1].part.getNode(),edits[edits.length-1].end);

		// let beforeStart = parts[0].getPrevious() as B_TextPart|undefined;
		// let beforeStartSi = beforeStart?.len ?? 0;
		// let afterEnd = parts[parts.length-1].getNext() as B_TextPart|undefined; // <-- this is instead of rect calc bc the selection may need to be calculated off screen, if these are null they'll need to be replaced by newly created parts
		// let afterEndSi = 0;

		// const gs = useGlobalStore();
		// const er = this.note?.getEditor().getBoundingClientRect()!;

		// 

		let afterList: B_TextPart[] = [];

		for (let i = 0; i < parts.length; i++) {
			let edit = parts[i];
			let text = edit.text;
			let skip = 0;

			let selEdit: B_TextPart | undefined = undefined;
			let selI = 0;
			let selEditEnd: B_TextPart | undefined = undefined;
			let selEndI = 0;

			let removedThisRound: B_TextPart[] = [];

			for (let j = i + 1; j < parts.length; j++) {
				let edit2 = parts[j];
				if (edit.parent != edit2.parent) break; // can't coalesce over block boundaries, doesn't make sense with this system
				if (edit.getNext() != edit2) break; // if something was between them then don't coalesce, since nothing can be within a singular TB_Text
				if (!edit.isCoalescable()) break;
				if (!edit2.isCoalescable()) break;
				if (!edit.canCoalesceWith(edit2)) break;
				if (!edit2.canCoalesceWith(edit)) break; // might be redundant, but needed just in case, the two isCoale.. checks above should be enough but this is just in case

				skip++;
				let beforeLen = text.length;
				text += edit2.text;
				// console.log("REMOVING::::",edit2);
				edit2.setText(""); // remove this part (TODO: temp for now)
				removed.push(edit2);
				removedThisRound.push(edit2);

				// console.log("test.....",edit2.getSpan()); // DEBUG

				if (this.tmpSel.enabled) {
					// console.log("check",edit2 == this.tmpSel.startPart,edit2.pid == this.tmpSel.startPart?.pid); // DEBUG
					if (edit2.pid == this.tmpSel.startPart?.pid) {
						// console.log("(((((((( found start",this.tmpSel.startPart,this.tmpSel.startI); // DEBUG
						selEdit = edit2;
						selI = beforeLen + this.tmpSel.startI;
					}
					if (edit2.pid == this.tmpSel.endPart?.pid) {
						selEditEnd = edit2;
						selEndI = beforeLen + this.tmpSel.endI;
					}
				}
			}

			i += skip;
			// edit.text = text; // set the accumulated text to the first part of the chain
			let keep = false;
			// console.log("----",edit.parent?.getChildrenLength(),edit.getSpan());
			if (edit.parent) {
				let children = edit.parent.getChildren();
				if (children.length == 1 && children[0] == edit) {
					if (edit.isEmpty()) keep = true; // <-- fixes bug where coalescing an entire block with blank blocks above and below would delete the empty blocks above and below
				}
			}
			edit.setText(text, keep); // <-- NOTE: not sure if keep is needed here, just trying to update everything to use setText instead of text setter
			if (text != "" && text != zws) afterList.push(edit);

			// vvv - maybe newer method...? <-- this is the new final stage of the new computed post selection algorithm -- seems to work pretty good!
			if (this.tmpSel.enabled) {
				// console.warn("warn",edit?.getSpan());

				if (selEdit) {
					this.tmpSel.startPart = edit;
					this.tmpSel.startI = selI;
					// console.error("[][] set sel start",selEdit.getSpan(),selI); // DEBUG
				}
				if (selEditEnd) {
					// if(!this.tmpSel.reverse){ // <-- to make sure caret ends up on the right side, independent of actual selection
					this.part = edit;
					this.si = selEndI;
					// console.log("use forw [2]",edit.getSpan(),selEndI); // DEBUG
					// }
					this.tmpSel.endPart = edit;
					this.tmpSel.endI = selEndI;
					// console.error("[][] set sel end",selEditEnd.getSpan(),selEndI); // DEBUG
				}
			}
		}

		// NEWER method that is calculation based
		// console.log("AFTER LIST",afterList.map(v=>v.getSpan())); // DEBUG important

		this.flagUpdateSel();

		// return parts.filter(v=>v.span != undefined);
		return { removed };
	}

	getEditRegions() {
		if (!this.note) return;

		let ar: Edit[] = [];

		if (!this.tmpSel.enabled) return;
		if (!this.tmpSel.startPart || !this.tmpSel.endPart) return;

		// let startNode = this.tmpSel.startPart?.getNode();
		// let endNode = this.tmpSel.endPart?.getNode();
		let [start, end, final, origin, reversed] = normalizeSelection({ part: this.tmpSel.startPart, si: this.tmpSel.startI }, { part: this.tmpSel.endPart, si: this.tmpSel.endI });

		let startNode = start.part.getNode();
		let endNode = end.part.getNode();
		let startI = start.si;
		let endI = end.si;

		if (!startNode || !endNode) {
			console.warn("no start or end", this.tmpSel);
			return;
		}

		let nodes = getSelectableNodesInRange(startNode, endNode, {
			onlyTextNodes: true
		});
		// console.log(nodes);
		// console.log(nodes.map(v => this.note?.getPartByNode(v)?.text));
		// console.log(nodes.map(v=>toRaw(this.note?.getPartByNode(v))));

		if (nodes.length == 0) {
			console.warn("getEditRegions [0]: none found");
			return;
		}
		if (nodes.length == 1) {
			let part = this.note.getPartByNode(nodes[0]);
			if (part) {
				console.log("--- SUCCESS!");
				ar.push({
					part,
					start: startI,
					end: endI,
					isBefore: false
				});
			}
			else {
				console.warn("getEditRegions [1]: couldn't find first part", nodes[0]);
				return;
			}
		}
		else {
			let firstPart = this.note.getPartByNode(nodes[0]);
			let lastPart = this.note.getPartByNode(nodes[nodes.length - 1]);
			if (!firstPart || !lastPart) {
				console.warn("getEditRegions [2]: couldn't find first or last part", firstPart, lastPart, nodes[0], nodes[nodes.length - 1]);
				return;
			}
			// console.log("pushed start",firstPart.getSpan());
			ar.push({
				part: firstPart,
				start: startI,
				end: firstPart.fLen,
				isBefore: false
			});
			for (let i = 1; i < nodes.length - 1; i++) {
				let node = nodes[i];
				let part = this.note.getPartByNode(node);
				if (!part) {
					console.warn("getEditRegions [3]: in the middle of sel, couldn't find part", node);
					continue;
				}

				// console.log("pushed middle",part.getSpan());
				ar.push({
					part,
					start: 0,
					end: part.fLen, // <-- switched these from .len to .fLen to make sure they get the whole part, if this causes problems just revert back, the line below with empty() check should cover most i though
					isBefore: false
				});
			}

			if (lastPart.isEmpty()) endI = lastPart.fLen; // <-- fixes bug where if you try to delete blank lines it doesn't work

			// console.log("pushed end",lastPart.getSpan());
			ar.push({
				part: lastPart,
				start: 0,
				end: endI,
				isBefore: true // <-- is this correct?
			});
		}

		// vvv - fixes bug where formatting exactly from the boundaries of a part would cause the cursor to get stuck afterwards (and duplicate TB_Icon2)
		return {
			edits: ar.filter(v => {
				if (v.start == v.end) {
					// console.warn("got rid of empty",v.part.getSpan(),v.start,v.end,v.part.text.length);
					return false; // don't want to keep accidental zero width selections
				}
				return true;
			}),
			start,
			end,
			final,
			origin,
			reversed
		};
	}
	getEditRegions_old() {
		// for(let i = 0; i < radius; i++){
		// 	this.moveBy(1,true);
		// }
		// let endPart = this.part;
		// let endNode = this.node;
		// let endSi = this.si;

		// for(let i = 0; i < radius*2; i++){
		// 	this.moveBy(-1,true);
		// }

		//////////
		let startPart = this.part;
		let startNode = this.node;
		let startSi = this.si;

		let endPart = this.part;
		let endNode = this.node;
		let endSi = this.si;

		// for(let i = 0; i < radius*2; i++){
		// 	this.moveBy(1,true,true);
		// }
		// let endPart = this.part;
		// let endNode = this.node;
		// let endSi = this.si;

		// for(let i = 0; i < radius*2; i++){
		// 	this.moveBy(-1,true,true);
		// }

		// 
		let sel = getSelection();
		if (sel) if (sel.rangeCount == 1) {
			let range = sel.getRangeAt(0);

			startNode = range.startContainer as ChildNode;
			startSi = range.startOffset;
			endNode = range.endContainer as ChildNode;
			endSi = range.endOffset;

			startPart = this.note?.getPartByNode(startNode);
			endPart = this.note?.getPartByNode(endNode);
		}

		console.log("START START", startSi, endSi);

		if (!(startPart instanceof B_TextPart && endPart instanceof B_TextPart)) {
			console.warn("they weren't parts", startPart, endPart);
			return;
		}

		let edits: Edit[] = [];

		if (!startNode) return;

		this.part = startPart;
		this.goto(startNode, startSi);

		edits.push({
			part: startPart,
			start: startSi,
			end: startPart.len,
			isBefore: false
		});

		while (this.part != endPart) {

			let newPart = this.findNextPart(1, v => {
				if (v == this.part) return false;
				return true;
			});
			if (!(newPart instanceof B_TextPart)) break;
			let newNode = newPart.getNode();
			if (!newNode) break;

			console.error("CUR CUR:", (this.part as B_TextPart).pid, newPart.pid);

			if (newPart == endPart) break;

			this.part = newPart;

			edits.push({ // can't be startPart and can't be endPart either so has to be the entire thing
				part: newPart,
				start: 0,
				end: newPart.len,
				isBefore: false,
			});

			this.goto(newNode, 1);
		}

		if (edits[0].part == endPart) {
			edits[0].end = endSi;
		}
		else {
			edits.push({
				part: endPart,
				start: 0,
				end: endSi,
				isBefore: true
			});
		}

		console.log(":: done", endPart.span, edits.map(v => v.part.constructor.name));
		console.log(edits);

		// 
		return edits;


		// ///////////////// method 1

		// console.log("start",startPart.text,startSi);

		// if(startPart == endPart){
		// 	let saveText = startPart.text.substring(startSi,endSi);
		// 	let afterText = startPart.text.substring(endSi);
		// 	startPart.text = startPart.text.substring(0,startSi);

		// 	let add = new TB_Text(startPart.parent,saveText).with(v=>{
		// 		v.color = "orange";
		// 		v.bold = true;
		// 		v.italic = true;
		// 	});
		// 	let after = startPart.cloneWithText(afterText);

		// 	startPart.parent?.addAfter(startPart,add);
		// 	startPart.parent?.addAfter(add,after);
		// }

		// wait(500).then(()=>{
		// 	this.goto(startPart.span?.childNodes[0]!,0);
		// });
	}

	async formatToNewPart(f:(b:B_Text,text:string,p:TB_Text)=>TB_Text,includeCoalescable=false,clearFormatting=false){
		if(!this.note) return;
		let p = this.part;
		if(!p) return;

		let s = this.tmpSel;
		if(!s.enabled) return;
		if(!s.startPart || !s.endPart) return;

		this.startHA("add-custom");

		await this.applyFormatting(p=>{
			if(p instanceof TB_Text){
				p.clearFormatting();
			}
		},undefined,{dontExpand:true});

		let edits = this.getEditRegions();

		if(edits){
			let list:B_TextPart[] = [];
			for(const e of [...edits.edits]){
				if(!e.part.isCoalescable() && !includeCoalescable){
					e.part.removeSelf();
					continue;
				}

				list.push(e.part);
			}
			
			let p2 = list[0];
			if(!p2) return;

			this.note.hist.opti.createRemoveDuplicates = false;

			// 
			let ind = p2.getIndex();
			let par = p2.getBlock();
			if(!par){
				this.note.hist.opti.createRemoveDuplicates = true;
				return;
			}
			par.dontCallRemoveSelf = true;
			
			let newPart = f(par,p2.text,p2 as TB_Text);
			par.addChildBeforeIndex(ind,newPart);

			p2.removeSelf();

			this.note.hist.opti.createRemoveDuplicates = true;
			let rev = this.tmpSel.reverse;
			this.clearSel();
			await newPart.focus(rev ? 0 : newPart.len);

			par.dontCallRemoveSelf = false;
		}
	}
	makeLink(){
		// if(!this.tmpSel.enabled) this.selectBlock(); // hmm not sure if i actually want this
		
		if(!this.tmpSel.enabled){

			if(this.part){
				if(this.part instanceof TB_Link){
					this.startHA("add-custom");
					let si = this.si;

					let p = this.part;
					let newP = new TB_Text(p.parent,p.text);
					p.addAfterThis(newP);
					newP.cloneFormattingFrom(p);
					p.removeSelf();

					newP.focus(si);
					
					// console.log("-----TRY");
					// cursor.formatToNewPart((b:B_Text,text:string,p:TB_Text)=>{
					// 	// return new TB_Text(b,text).cloneFormattingFrom(p);
					// 	console.log("TRYING");
					// 	return new TB_Text(b,text);
					// },true);
				}
			}
			
			return;
		}
		
		this.formatToNewPart((p:B_Text,text:string)=>{
			return new TB_Link(p,text);
		});
	}
	selectBlock(part?:B_TextPart|Block<any>){
		let b:Block<any>|undefined = undefined;
		if(!part) part = this.part;
		if(!part) return;
		if(part instanceof B_TextPart) b = part.getBlock();
		else b = part;
		if(!b) return;
		let first = b.getFirstChild();
		let last = b.getLastChild();
		if(!first || !last) return;

		this.setTmpSel(first,0,last,last.len);

		return true;
	}

	getCorrectNewNode(newPart: B_TextPart | undefined, newNode: Node | undefined, newSi: number) {
		// console.log(newPart,newNode,newSi);
		if (newNode?.nodeType != document.TEXT_NODE && newNode instanceof Element) {
			let span = newNode.querySelector("[pid]");
			if (!span && newNode.hasAttribute("pid")) span = newNode; // [1] -- these two lines fix the issue of clicking in the margins not able to to select the end of a line that ended with TB_Icon2
			if (span) {
				// newPart = cursor.note?.partMap.get(parseInt(span.getAttribute("pid") ?? "-1"));
				newPart = cursor.note?.getPartByNode(span); // [2]
				if (newPart) {
					newNode = newPart.getNode();
					if (newPart.len == 0 || !newPart.getPrevious()) newSi = 0;
					else newSi = 1;
					// console.warn(":: PICKED NEW: ", newNode, newSi, newPart);
				}
				else {
					console.warn("failed to find part... [2]");
					return;
				}
			}
			else {
				console.warn("failed to find sub text part... [1]");
				return;
			}
		}

		if (newPart?.isEmpty()) {
			// console.log("empty, new si = 0"); // DEBUG
			newSi = 0; // <-- new to try to get blank lines working when moving vertically (needed!)
		}

		return {
			newPart,
			newNode,
			newSi
		};
	}

	// 

	async makeLineAbove(select = true, from?: Block<any>) {
		let b = from ?? this.part?.getBlock();
		if (!b) return;
		if (!b.parent) return;

		let t = createBlankTextBlock(b.parent);
		t.indent = b.indent;
		t.indentData = {...b.indentData};
		b.parent.addBefore(b, t);
		t._updateIndentInfo();
		if (select) {
			await wait(0);
			this.gotoPart(t.getFirstChild(), 0);
		}
		return reactive(t);
	}
	async makeLineBelow(from?: Block<any>) {
		let b = from ?? this.part?.getBlock();
		if (!b) return;
		if (!b.parent) return;

		let t = new B_Text(b.parent, false);
		t.indent = b.indent;
		t.indentData = {...b.indentData};
		t.addChild(new TB_Text(t, zws)); // <-- order switched here would be better so the parent is added first
		b.parent.addAfter(b, t);
		console.warn("------ind: "+t.getIndex());
		t._updateIndentInfo();
		console.log("add after line below",b,t);
		// console.log("_____RES",res);
		// alert(t.exists());
		await wait(0);
		this.gotoPart(t.getFirstChild(), 0);
		// console.log("REFFFFF",t.parts[0],t.parts[0].parent);
		return reactive(t);
		// return t;
		// return res;
		// return shallowReactive(t); // <-- why is this needed TT
		// return b.parent
	}

	async makeGlobalLineAbove(select = true, root=false) {
		let from = root ? this.part?.getRootBlock() : this.part?.getBlock();
		if(!root && from){
			if(from.parent != this.note) from = from.parent;
		}
		return await this.makeLineAbove(select, from);
	}
	async makeGlobalLineBelow(root=false) {
		let from = root ? this.part?.getRootBlock() : this.part?.getBlock();
		if(!root && from){
			if(from.parent != this.note) from = from.parent;

			// vvv - if you can't put a new line here then go up in parents until you can
			// while(from?.parent && !from?.parent?.canAddChild(new B_Text(undefined))){
			// 	from = from.parent;
			// }
		}
		console.log("from",from);
		return await this.makeLineBelow(from);
	}

	// 

	async backspaceSel() {
		if (!this.part) return;
		if (!this.tmpSel.enabled) return;
		if (!this.tmpSel.startPart || !this.tmpSel.endPart) return;

		console.log(":: backspace sel");
		let { edits } = this.getEditRegions() ?? {};
		// console.log("edits", edits);
		if (!edits) return;

		let curParent: Block<any> | undefined;

		this.dontRefillEmpties = true;

		if (edits && edits.length) {
			// let last = edits[0].part.getPrevious();
			// let last2 = edits[edits.length-1].part.getNext();
			// let parents = new Set(edits.map(v=>v.part.parent).filter(v=>!!v));

			let [start, end] = normalizeSelection({ part: this.tmpSel.startPart, si: this.tmpSel.startI }, { part: this.tmpSel.endPart, si: this.tmpSel.endI });
			// this.gotoPart(start.part,start.si);
			// await wait(0);
			let preStart = start.part.getPrevious();
			let postEnd = end.part.getNext();
			let afterEnd = this.findNextPart(1, undefined, end.part);
			// let backspaced = false;
			let hasKept = false;
			// console.log("PARENTS SIZE",parents.size);

			for (const e of edits) {
				if (!curParent) curParent = e.part.parent;
				if (curParent != e.part.parent && end.si != end.part.len) { // <-- second check here fixes the issue of selecting a whole line and deleting/replacing with text, we want it to just delete the text in this case, not merge up the one below
					e.part.backspace(0, true, false); // little trick to make deleting across block boundaries hopefully trigger a backspace to merge them into this one
					curParent = e.part.parent;
					// backspaced = true;
				}
				let text = e.part.text.substring(0, e.start) + e.part.text.substring(e.end);

				let keep = false;
				// if(!hasKept && text == "" && parents.size == 1){ // <-- we only want to keep one, if it's empty, and if it was all within the same block
				if (!hasKept && text == "" && start.si == 0 && !start.part.getPrevious()) { // <-- NEW: fixes issue where selecting full lines should keep at least one left, now also works with multiple sets of blocks
					// text = zws;
					keep = true;
					hasKept = true;
				}

				if (keep) text = zws;

				// console.log(`text: [${text.length}]`);
				if (keep) dontRemoveZWS = true; // <-- to go with the stuff above, if we're keeping, need to make sure setting that blank zws keeps it around, just empty
				e.part.setText(text, keep);
				if (keep) dontRemoveZWS = false;
			}

			// --- to fix up positions at the end
			await wait(0);
			if (start.part.partExists()) this.gotoPart(start.part, start.si);
			else if (preStart instanceof B_TextPart && preStart.partExists()) {
				this.gotoPart(preStart, preStart.len);
				console.warn("-- used pre start");
			}
			else if (end.part.partExists()) {
				this.gotoPart(end.part, 0);
				console.log("-- used end");
			}
			else if (postEnd instanceof B_TextPart && postEnd.partExists()) {
				this.gotoPart(postEnd, 0);
				console.log("-- used post end");
			}
			else if (afterEnd instanceof B_TextPart) {
				this.gotoPart(afterEnd, 0);
				console.log("-- used AFTER end");
			}
			else console.warn("no available part existed", end.part);

			// console.log(last,last2);
			// if(last && last instanceof B_TextPart) last.focus(last.len);
			// else if(last2 && last2 instanceof B_TextPart) last2.focus(0);

			// if(last) if(last instanceof B_TextPart){
			// 	last.focus();
			// 	last2 = undefined;
			// }
			// if(last2) if(last2 instanceof B_TextPart) last2.focus(last2.len);

			this.clearSel();
			this.flagUpdateSel();
		}

		this.note?.applyAction("backspace sel");

		this.dontRefillEmpties = false;


		/////

		// let start = this.tmpSel.startPart;
		// let startI = this.tmpSel.startI;
		// let end = this.tmpSel.endPart;
		// let endI = this.tmpSel.endI;

		// if(!start || !end){
		// 	console.warn("can't backspace sel with start and end",start,end);
		// 	return;
		// }

		// let newEnd = endI == end.len ? end : end.splitSelfAt(endI); // for some reason, end must be done before start or else the end one won't split
		// let newStart = startI == 0 ? start : start.splitSelfAt(startI);

		// if(!newStart || !newEnd){
		// 	console.warn("failed to create splits",newStart,newEnd);
		// 	return;
		// }

		// await wait(0); // have to wait before being able to get nodes, or else they will completely disappear, somehow

		// let startNode = newStart.getNode();
		// let endNode = newEnd.getNode();

		// if(!startNode || !endNode){
		// 	console.warn("failed to get nodes of new splits",startNode,endNode);
		// 	return;
		// }

		// let nodes = getSelectableNodesInRange(startNode,endNode,{
		// 	onlyTextNodes:true
		// });
		// console.log("nodes",nodes.map(v=>v.textContent));

		// nodes.pop(); // the last one is the text after the last split

		// // >> nodes now contains the list of all B_TextPart nodes within the selection

		// for(const n of nodes){
		// 	let p = this.note?.getPartByNode(n);
		// 	if(!p){
		// 		console.warn("backspaceSel: couldn't find part by node to delete",n);
		// 		continue;
		// 	}
		// 	p.removeSelf();
		// }

		// console.log(nodes.map(v=>v.textContent));

		/////////

		// let si0 = this.si;
		// let part0 = this.part;

		// let p = this.part as B_TextPart;
		// let newPart = p.splitSelfAt(this.si);

		// if (newPart) {
		// 	await wait(0);
		// 	this.gotoPart(newPart, 0);
		// 	await wait(0);
		// 	this.moveToCursor();
		// }

		// let si = this.si;
		// let part = this.part;

		// if (this.part.parent?.parent) {
		// 	let line = await this.makeLineBelow();
		// 	if (!line) return;

		// 	let rightChain = p.getRightChain([], si0 == 0 && part0.getPrevious != undefined); // -- FINALLY! should work for both enter in middle of shift+enter and also when shift+enter line start is a new text part
		// 	let i = 0;
		// 	for (const c of rightChain) {
		// 		c.moveTo(line);
		// 		if (i == rightChain.length - 1) c.focus();
		// 		i++;
		// 	}
		// }

		// await wait(0);
		// this.gotoPart(part as B_TextPart, si);
		// let lastY = this.cy;
		// this.moveBy(1);
		// if (this.cy == lastY) {
		// 	this.moveBy(-1);
		// }
	}

	async regularEnter(){
		let b = cursor.part?.getBlock() as B_Text;

		// if(cursor.isStartOfSubLine()) cursor.flipEquivalentLinePos();

		// cursor.flipEquivalentLinePos();

		// cursor.dontAutoScroll = true; // <-- not sure why this was here in the first place...
		let end = () => {
			// cursor.dontAutoScroll = false;
			cursor.note?.applyAction("enter");
		};

		if(b instanceof B_Text && cursor.si == 0 && b.getChildrenLength() == 1 && b.getChildAt(0)?.isEmpty()){
			let res = b.fireEvt("onEmptyTextBlockEnter");
			// console.log("RES",res,res.done);
			if(res?.done){ // if it was consumed by something
				end();
				return;
			}
		}

		if (b) {
			if (b.isEmpty()) {
				if (b.indent > 0) {
					b.indentBy(-1);
					end();
					return;
				}
				else {
					await cursor.makeLineBelow();
					end();
					return;
				}
			}
			else {
				if (!cursor.part?.getNext() && cursor.si == (cursor.part as B_TextPart).len) {
					await cursor.makeLineBelow();
					end();
					return;
				}
				if (!cursor.part?.getPrevious() && cursor.si == 0) {
					let p = cursor.part as B_TextPart;
					await cursor.makeLineAbove(false);
					p.focus(0);
					end();
					return;
				}
			}
		}

		// split line (and at current part) and move right side below

		if (cursor.part) {
			let si0 = cursor.si;
			let part0 = cursor.part;

			let p = cursor.part as B_TextPart;
			let newPart = p.splitSelfAt(cursor.si);

			if (newPart) {
				await wait(0);
				// cursor.gotoPart(p,p.len);
				cursor.gotoPart(newPart, 0);
				// console.log(cursor.si,cursor.part.text);
				await wait(0);
				cursor.moveToCursor();
			}

			let si = cursor.si;
			let part = cursor.part;

			if (cursor.part.parent?.parent) {
				// 
				let line = await cursor.makeLineBelow();
				// let line = createBlankTextBlock(cursor.part.parent.parent);
				// cursor.part.parent.parent.addAfter(cursor.part.parent,line);
				if (!line) {
					end();
					return;
				}

				// line = note.lines[1] as B_Text;


				// let line = new B_Text(cursor.part.parent.parent,false);
				// cursor.part.parent.addAfterThis(line);
				// await wait(500);

				// let c = p.getRightChain()[0];//.moveTo(line);
				// c.moveTo(line);
				// c.focus();

				// newPart.moveTo(line);

				// c.removeSelf();

				// c.parent = line;
				// line.parts.push(c);

				// line.indentBy(1);
				// console.log("LINEEEE",line);
				// return;
				// await wait(500);
				// line.parts.splice(0,1);
				// line.parts.push(new TB_Text(line,"hi"));
				// console.log(line);

				// console.log(p.getRightChain().map(v=>v.text)); // print out right chain
				// let rightChain = p.getRightChain([],si == 0);
				let rightChain = p.getRightChain([], si0 == 0 && part0.getPrevious != undefined); // -- FINALLY! should work for both enter in middle of shift+enter and also when shift+enter line start is a new text part
				// console.log("right chain",rightChain,line);
				let i = 0;
				for (const c of rightChain) {
					// console.log("CCC:",c);
					c.moveTo(line);
					// await wait(5);
					if (i == rightChain.length - 1) c.focus();
					i++;
					// let c2 = c.cloneWithText(c.text);
					// if(c2) line.parts.push(c2);
					// c.parent = line;
					// line.parts.push(c);
				}

				line.cleanupChildren();
			}

			await wait(0);
			end();
			cursor.gotoPart(part as B_TextPart, si);
			let lastY = cursor.cy;
			cursor.moveBy(1);
			if (cursor.cy == lastY) {
				cursor.moveBy(-1);
			}

			// console.log("---");
			// console.log(p.getRightText());

			return;
		}
	}

	getCurBlock(){
		return this.part?.getBlock();
	}

	getBlocksInSelection(){
		if(!this.tmpSel.enabled){
			let b = this.getCurBlock();
			if(!b) return;

			return [b];
		}
		else{
			let edits = this.getEditRegions();
			if(!edits) return;
			let way = 0;

			let blocks:Set<Block<any>> = new Set();
			
			for(const e of edits.edits){
				let b = e.part.getBlock();
				if(!b){
					continue;
				}

				blocks.add(b);
			}

			return [...blocks];
		}
	}

	addYouTubeVideo(id:string,b?:Block<any>){
		if(!b) b = this.part?.getBlock();
		if(!b) return;
		// alert("id: "+id);
		if(b && id){
			cursor.startHA("add-custom");
			let b2 = new B_Video(b.parent);
			b2.data.data = {
				type:"youtube",
				id
			};
			b.addAfterThis(b2);
			// b2.addChild(createBlankTextBlock(b2,"hello"));
			b2.addTimestamp(0);
			b2.focusFirstPart(true);

			b.removeSelf();

			b2.focusFirstPart();
		}
	}

	async refocus(delay=true){
		if(delay) await wait(0);
		this.moveToCursor();
	}

	copy(){
		if(!this.note) return;
		if(!this.part) return;
		if(!this.tmpSel.enabled) return;
		let n = this.note;
		// going to both copy with and without formatting

		console.log("copy");
		let res = this.getEditRegions();
		if(!res){
			console.warn("couldn't get edit regions");
			return;
		}

		let plain = "";
		let html = document.createElement("div");
		
		// let curBlock:Block<any>|undefined = undefined;
		// for(const e of res.edits){
		// 	let b = e.part.getBlock();
		// 	if(curBlock != b){
		// 		if(curBlock !== undefined){
		// 			// not first time
		// 			plain += "\n\n"; // blank lines between blocks
		// 		}
		// 		curBlock = b;
		// 	}
		// 	let text = e.part.text.substring(e.start,e.end);
		// 	text.replace(/\u200B/g,""); // <-- replace all zws, do we want to do this?
		// 	plain += text;
		// }

		let s = this.tmpSel;

		let startPart = s.startPart;
		let startI = s.startI;
		let endPart = s.endPart;
		let endI = s.endI;
		if(!startPart || !endPart) return;

		if(s.reverse){
			let tmp = endPart;
			let tmp2 = endI;
			endPart = startPart;
			endI = startI;
			startPart = tmp;
			startI = tmp2;
			// [startPart,endPart] = [endPart,startPart];
		}
		
		const range = document.createRange();
		range.setStart(startPart?.getNode()!, 0);
		range.setEnd(endPart?.getNode()!, endPart?.getNode()!.textContent?.length ?? 0);
		const root = range.commonAncestorContainer as HTMLElement;
		let rootBlock = n.getBlockByElm(root);
		// console.log("ROOT?",root,rootBlock);

		let startPath = startPart.getPath();
		let endPath = endPart.getPath();

		let map = new Map<number,HTMLElement>();
		
		let list = n.walkBlocks(1,rootBlock,(b,par)=>{
			let p = b.getPath();
			// if(b.)
			if(comparePathsNeutral(p,startPath) < 0) return "ignore";
			if(comparePathsNeutral(p,endPath) > 0) return "ignore";
			if(!par) return "ignore";

			let parHTML = map.get(par.bid) ?? html;
			
			if(b instanceof B_Text){
				let elm2 = document.createElement("p");
				let outer = elm2 as HTMLElement;
				for(let i = 0; i < b.indent; i++){
					let ul = document.createElement("ul");
					let li = document.createElement("li");
					ul.appendChild(li);
					li.appendChild(outer);
					outer = ul;
				}
				// elm2.className = "b-text";
				parHTML.appendChild(outer);
				map.set(b.bid,elm2);
			}
			else if(b instanceof TB_Text){
				let elm2 = document.createElement("span");
				let text = "";
				if(b == startPart && b == endPart){
					text = b.text.substring(startI,endI);
				}
				else if(b == startPart){
					text = b.text.substring(startI,b.len);
				}
				else if(b == endPart){
					text = b.text.substring(0,endI);
				}
				else text = b.text;

				text = text.replace(/\u200B/g,"");
				plain += text;

				let decor:string[] = [];
				if(!isColorBlack(b.format.color)) elm2.style.color = b.format.color;
				if(b.format.bold) elm2.style.fontWeight = "bold";
				if(b.format.italic) elm2.style.fontStyle = "italic";
				if(b.format.underline) decor.push("underline");
				if(b.format.highlight) elm2.style.backgroundColor = "yellow";
				if(b.format.strikethrough) decor.push("line-through");
				if(b.format.wavyUnderlineTest){
					let comp = b.getSpan()?.computedStyleMap();
					let copyProp = (name:string)=>{
						elm2.style[name as any] = comp!.get(name)?.toString() ?? "unset";
					};
					// elm2.style = (b.getSpan() as HTMLSpanElement)?.style as unknown as string;

					/* text-decoration-style:wavy; */
					/* text-decoration-thickness:1.5px; */
					/* text-underline-offset:2px; */
					/* text-decoration-color:darkorchid; */
					/* font-size:1.5em; */
					/* font-family:cursive; */
					/* color:mediumaquamarine; */
					/* text-shadow:0px 5px 5px rgba(255,0,0,0.6); */
					copyProp("font-size");
					copyProp("font-family");
					copyProp("color");
					copyProp("text-shadow");
					copyProp("text-underline-offset");
					copyProp("text-decoration-style");
					copyProp("text-decoration-color");
					copyProp("text-decoration-thickness");
				}
				elm2.style.textDecoration = decor.join(" ");
				
				
				elm2.textContent = text;
				parHTML.appendChild(elm2);
			}
			
			return "accept";
		},(b)=>{ // ...after going through children...
			if(b instanceof B_Text){
				plain += "\n\n";
			}
		});
		console.log("list",list);

		plain = plain.trim();
		let formatted = html.outerHTML;

		console.log("COPY OUTPUT\n",`[${plain}]`,"\n---\n",`[${formatted}]`);

		navigator.clipboard.write([
			new ClipboardItem({
				"text/plain":plain,
				"text/html":formatted
			})
		]);
	}
}



export class Cursor {
	constructor(ind: number, si: number, line: number, col: number, ref: HTMLElement | undefined) {
		this.line = line;
		this.col = col;
		this.ref = ref;
		this.pid = ind;
		this.si = si;
	}
	ref?: HTMLElement;
	line = 0;
	col = 0;
	pid = 0;
	si = 0;
	x = 0;
	y = 0;
	fontSize = "16px";
	lastX = 0;

	selRanges: SelRect[] = [];

	dontClearSel = false;
	moveTo(line: number, col: number, ref: HTMLElement | undefined, si = 0, calcPID = true) { // USED TO BE FALSE DEFAULT
		if (!this.isSel) if (!this.dontClearSel) this.clearSel();
		if (!ref) {
			this.line = 0;
			this.col = 0;
			this.pid = 0;
			this.si = 0;
			this.ref = undefined;
			this.updatePos();
			return;
		}
		this.line = line;
		this.col = col;
		this.ref = ref;
		this.si = si;
		if (calcPID) {
			this.pid = parseInt(ref.getAttribute("pid") ?? "0");
		}
		this.updatePos();
		// this.keepLowerLine = false;
	}
	moveToCursor(e: MouseEvent) {
		let si = 0;
		this.keepLowerLine = false;

		if (document.caretPositionFromPoint) {
			let pos = document.caretPositionFromPoint(e.x, e.y);
			// console.log("POS",pos);
			if (!pos) return;
			si = pos!.offset;

			// console.log(pos.offsetNode,pos.offset);

			// :: V6
			// let c = note.cursor;
			// let left = c.getPrevNode(pos.offsetNode);
			// let block1 = c.getTextBlock(left);
			// let block2 = c.getTextBlock(pos.offsetNode);

			// if(si == 0 && block1 != block2){
			// 	c.keepZero = true;
			// }

			// c.moveTo(0,0,c.getTextPart(pos!.offsetNode),si,true);
			// c.updateLastX();

			if (e.button == 0) startDragging(e);
		}
		else {
			requestAnimationFrame(() => {
				let sel = getSelection();
				if (!sel || !sel.rangeCount) return;
				let r = sel.getRangeAt(0);

				// :: V6
				// note.cursor.moveTo(0,0,note.cursor.getTextPart(sel.focusNode as Node),r.endOffset,true);
				// note.cursor.updateLastX();

				if (e.button == 0) startDragging(e);
			});
		}
	}

	updateLastX() {
		if (!this.note) return;
		if (this.noUpdateLastX) return;
		let r = this.note.getEditor()!.getBoundingClientRect();
		this.lastX = r.x + this.x;
	}

	note!: Note;

	keepZero = false;
	keepLowerLine = false;
	_noUpdatePos = 0;
	disableUpdatePos() {
		this._noUpdatePos++;
	}
	enableUpdatePos() {
		this._noUpdatePos--;
		if (this._noUpdatePos < 0) this._noUpdatePos = 0;
	}
	updatePos() {
		// if(this._noUpdatePos > 0) return;
		if (!this.ref) {
			this.ref = this.getCurElm();
			if (!this.ref) {
				console.warn("could not move cursor, there was no ref");
				return;
			}
		}

		// let curNode = this.getCurNode();
		// if(!curNode){
		// 	console.warn("no current node");
		// 	return;
		// }
		let curPart = this.getPart(this.pid);
		if (!curPart) {
			console.warn("no current part");
			return;
		}

		this.ref = this.getCurElm(); // <-- added later, maybe will fix some things

		if (curPart.len == 0) {
			let dir = 1;
			let next = this.getNextElm(1);
			if (!next) {
				next = this.getNextElm(-1);
				dir = -1;
			}
			if (!next) {
				console.warn("part was empty and there was nothing to the right or left, no where to go, is the editor empty???");
				// return;
			}
			else {
				let part = this.getPartByElm(next);
				if (!part) {
					console.warn("uh this should never print, if so some things are probably really screwed up with the textpart registry!!");
					return;
				}
				let tar = dir == 1 ? 0 : part.len;
				this.keepZero = true;
				this.moveTo(0, 0, next, tar, true);
				return;
			}
		}

		// 

		if (!this.keepZero) if (this.si == 0 && !this.isStartOfLine()) {
			let left = this.getPartByElm(this.getNextElm(-1));
			if (left) {
				this.ref = this.getPartSpan(left.pid) as HTMLElement;
				this.pid = left.pid;
				this.si = left.len;
			}
		}
		this.keepZero = false;

		// let r = this.ref.getBoundingClientRect();
		let editor = this.note.getEditor();

		// let res = getTextIndexAndCoordinates(this.ref,this.line,this.col,r.width);
		// if(!res){
		//     console.warn("failed to get ind and coord info");
		//     return;
		// }

		// console.log("res",res.index,this.line,this.col);
		// let coords = getCaretCoordinatesFromIndex(this.ref,res.index);
		// if(!coords){
		//     console.warn("no coords found");
		//     return;
		// }
		// console.log("COORDS",coords);

		// //////////////////////////////

		// let editor = document.querySelector(".editor")! as HTMLElement;

		// let res = getTextIndexAndCaretCoordinates(editor.children[1] as HTMLElement,this.line,this.col,r.width);
		// if(!res){
		//     console.warn("could not get index and caret coords");
		//     return;
		// }
		// console.log("RES",res,this.ref);

		let editorR = editor.getBoundingClientRect();
		// this.x = res.x - editorR.x;
		// this.y = res.y - editorR.y;

		// let slice = this.ref.textContent!.substring(0,this.ind);

		// let {fontSize} = setMeasureText(this.ref);
		// this.fontSize = `${r.height}px`;

		// //////////////////////////////

		let range = document.createRange();
		// let node = this.ref.children[0].childNodes[0];
		let node = this.getCurNode();
		if (!node) {
			console.warn("no cur node...?", this.pid, this.ref, this.si);
			return;
		}
		// console.log("node",node);

		this.si = Math.min(this.si, (node.textContent ?? "").length);
		let ind = this.si;
		if (this.keepLowerLine) ind++;
		range.setStart(node, this.si);
		let part = this.getPartByElm(this.getTextPart(node));
		range.setEnd(node, Math.min(ind, part?.len ?? 0));
		let rect = range.getBoundingClientRect();

		// let dummy = node

		this.fontSize = `${rect.height}px`;

		this.x = rect.x - editorR.x;
		this.y = rect.y - editorR.y;

		// console.log("LOWER LINE",this.keepLowerLine);
		// if(this.keepLowerLine) this.x -= rect.width;
		// this.keepLowerLine = false; // ??? should this be disabled???

		// UPDATE SEL
		if (this.isSel) if (!this.noUpdateSel && !this.dontClearSel) {
			// let prev = {...this.selEnd} as Required<typeof this.selEnd>;
			this.selEnd = {
				node,
				ind: this.si
			};
			// if(this.hasSel()){
			// 	let res = this.getSelEnds();

			// 	if(res){
			// 		if(res.endNode != node){
			// 			this.selStart = start;
			// 		}
			// 	}
			// }
			// console.log("NEW END:",this.selEnd.node,this.noUpdateSel,this.dontClearSel);
			this.updateSel();
		}

		// getSelection()?.collapseToStart();
		// getSelection()?.removeAllRanges();

		// 
		// note.focusInp();
	}
	_disableCursorAnim = 0;
	disableCursorAnim() {
		if (this._disableCursorAnim == 0) {
			let caret = this.getCaretElm();
			// console.log("CARET (DISABLE)",caret);
			caret?.classList.add("disable-anim");
		}
		this._disableCursorAnim++;
	}
	enableCursorAnim() {
		this._disableCursorAnim--;
		if (this._disableCursorAnim == 0) {
			let caret = this.getCaretElm();
			// console.log("CARET (ENABLE)",caret);
			caret?.classList.remove("disable-anim");
		}
		if (this._disableCursorAnim < 0) this._disableCursorAnim = 0;
	}
	getCaretElm() {
		return this.note.getEditor()?.querySelector(".fake-cursor");
	}

	getCurElm() {
		let editor = this.note.getEditor();
		let elm = editor.querySelector(`.part[pid="${this.pid}"]`);
		if (!elm) {
			console.warn("failed to find part with id:", this.pid);
		}
		return elm as HTMLElement;
	}
	getNextElm(off = 1, from?: Node) {
		let editor = this.note.getEditor();
		let cur = from ? this.getTextPart(from) : this.getCurElm();
		if (!cur) {
			console.warn("failed to find next part, no current");
			return;
		}
		let list = [...editor.querySelectorAll(".part")];
		let curI = list.indexOf(cur);

		let tarI = curI + off;
		// if(tarI < 0) tarI = 0;
		if (tarI < 0) return undefined;
		// else if(tarI >= list.length) tarI = list.length-1;
		else if (tarI >= list.length) return undefined;
		let next = list[tarI];
		// this.pid = parseInt(next.getAttribute("pid") ?? "0"); // TEMP MAYBE???
		return next as HTMLElement | undefined;
	}
	getTextPart(node: Element | Node | undefined): HTMLElement | undefined {
		if (!node) return;
		if (node.nodeType == node.ELEMENT_NODE && (node as Element).classList.contains("part")) return node as HTMLElement;
		return this.getTextPart(node.parentElement!);
	}
	getTextBlock(node: Element | Node | undefined): HTMLElement | undefined {
		if (!node) return;
		if (node.nodeType == node.ELEMENT_NODE && (node as Element).classList.contains("block")) return node as HTMLElement;
		return this.getTextBlock(node.parentElement!);
	}

	getPrevNode(from?: Node) {
		return this.getTextNode(this.getNextElm(-1, from));
	}
	getCurNode() {
		return this.getTextNode(this.getCurElm());
	}
	getNextNode(from?: Node) {
		return this.getTextNode(this.getNextElm(1, from));
	}
	getPrevText(from?: Node) {
		return this.getPrevNode(from)?.textContent;
	}
	getCurText() {
		return this.getCurNode()?.textContent;
	}
	getNextText(from?: Node) {
		return this.getNextNode(from)?.textContent;
	}

	hasSel() {
		return !!this.selStart && !!this.selEnd;

		// let sel = getSelection();
		// if(!sel || sel.rangeCount == 0) return false;

		// return !sel.isCollapsed;
	}
	getSelEnds() {
		// let sel = getSelection();
		// if(!sel || sel.rangeCount == 0) return;
		if (!this.hasSel()) return;

		// let startNode = sel.anchorNode;
		// let startInd = sel.anchorOffset;
		// let endNode = sel.focusNode;
		// let endInd = sel.focusOffset;
		let startNode = this.selStart!.node;
		let startInd = this.selStart!.ind;
		let endNode = this.selEnd!.node;
		let endInd = this.selEnd!.ind;
		let startElm = this.getTextPart(startNode!);
		let endElm = this.getTextPart(endNode!);
		if (!startElm || !endElm) return;

		let all = [...document.querySelectorAll(".part")];
		let startI = all.indexOf(startElm);
		let endI = all.indexOf(endElm);
		if (startI > endI || (startI == endI && endInd < startInd)) {
			let tmpElm = endElm;
			let tmpNode = endNode;
			let tmpInd = endInd;
			endElm = startElm;
			endNode = startNode;
			endInd = startInd;
			startElm = tmpElm;
			startInd = tmpInd;
			startNode = tmpNode;
		}

		return {
			startElm, startNode, startInd,
			endElm, endNode, endInd
		};
	}
	clearSel(collapseMode: number = 0) {
		// let sel = getSelection();
		// if(!sel) return;
		if (!this.hasSel()) return;

		if (collapseMode == 0) {
			// sel.removeAllRanges(); // default
		}
		else if (collapseMode == 1) {
			// sel.collapseToStart();

			let res = this.getSelEnds();
			if (!res) return;

			// console.warn("collapse START",res.startElm,res.startInd,res.endElm,res.endInd);
			this.moveTo(0, 0, res.startElm, res.startInd, true);
			// this.moveTo(0,0,this.getTextPart(this.selStart!.node),this.selStart!.ind,true);
		}
		else if (collapseMode == 2) { // is this the same as the first? nope xD
			// sel.collapseToEnd();

			let res = this.getSelEnds();
			if (!res) return;

			// console.warn("collapse END");
			this.moveTo(0, 0, res.endElm, res.endInd, true);
			// this.moveTo(0,0,this.getTextPart(this.selEnd!.node),this.selEnd!.ind,true);
		}
		this.selStart = null;
		this.selEnd = null;
		this.selRanges = [];
		let caret = this.getCaretElm();
		if (caret) caret.classList.remove("sel-hide");
	}
	selStart: {
		node: Node,
		ind: number
	} | null = null;
	selEnd: {
		node: Node,
		ind: number
	} | null = null;
	_isSel = false;
	get isSel() {
		return this._isSel;
	}
	set isSel(v: boolean) {
		this._isSel = v;
	}
	getNormalized(node: Node, ind: number) {

	}
	startSel(startNode?: Node, startInd?: number) {
		// console.log("-- start sel");

		this.isSel = true;

		if (this.hasSel()) return;
		let curNode = startNode ?? this.getCurNode();
		if (!curNode) return;
		let ind = startInd ?? this.si;
		this.selStart = {
			node: curNode,
			ind
		};
		this.selEnd = {
			node: curNode,
			ind
		};
	}
	/**
	 * This just ends the creation of a selection, doesn't clear it
	 */
	endSel() {
		// console.log("-- end sel");
		this.isSel = false;
		if (this.hasSel()) {
			if (this.selStart!.node == this.selEnd!.node && this.selStart!.ind == this.selEnd!.ind) {
				console.log(this.selStart, this.selEnd);
				this.clearSel();
			}
		}
	}
	noUpdateSel = false;
	noUpdateLastX = false;
	updateSelCnt = 0;
	updateSel(force = false) {
		// if(!force) return;
		if (this.noUpdateSel) return;
		if (!this.selStart) return;
		if (this._noUpdatePos > 0) return;

		this.noUpdateSel = true;
		this.dontClearSel = true;
		this.noUpdateLastX = true;

		// let sel = getSelection();
		// if(!sel){
		if (!this.hasSel()) {
			this.noUpdateSel = false;
			this.dontClearSel = false;
			return;
		}
		// if(sel.rangeCount == 0){
		// let range = document.createRange();
		// sel.addRange(range);
		// }
		// let range = sel.getRangeAt(0);

		if (!this.selEnd) this.selEnd = { ...this.selStart } as Required<typeof this.selStart>;

		let startNode = this.selStart.node;
		let startInd = this.selStart.ind;
		let endNode = this.selEnd.node;
		let endInd = this.selEnd.ind;

		// maybe need to check ordering?

		// range.setStart(startNode,startInd);
		// range.setEnd(endNode,endInd);
		// // console.log("COLLAPSED: ",range.collapsed);
		// if(range.collapsed){ // it was the wrong direction, try again
		// 	range.setStart(endNode,endInd);
		// 	range.setEnd(startNode,startInd);
		// }

		let editor = this.note.getEditor();
		// let editorRect = editor.getBoundingClientRect();

		// NEW METHOD USING CUSTOM SELRANGES
		this.selRanges = [];
		// if(false) for(const rect of range.getClientRects()){
		// 	this.selRanges.push({
		// 		x:rect.x - editorRect.x,
		// 		y:rect.y - editorRect.y,
		// 		w:rect.width,
		// 		h:rect.height,
		// 		start:false,
		// 		end:false,
		// 	});
		// }

		let firstPos = this.getPos(startNode, startInd)!;
		let endPos = this.getPos(endNode, endInd)!;

		let dir2 = 1;
		if (endPos.y < firstPos.y || (endPos.y == firstPos.y && endPos.x < firstPos.x)) {
			dir2 = -1;
			let tmp = endPos;
			let tmpNode = endNode;
			let tmpInd = endInd;
			endPos = firstPos;
			endNode = startNode;
			endInd = startInd;
			firstPos = tmp;
			startNode = tmpNode;
			startInd = tmpInd;
		}

		// Use a hidden native selection to get all rects at once
		const sel = window.getSelection();
		if (!sel) return;
		sel.removeAllRanges();
		const range = document.createRange();
		range.setStart(startNode, startInd);
		range.setEnd(endNode, endInd);
		sel.addRange(range);

		const editorRect = this.note.getEditor().getBoundingClientRect();
		this.selRanges = [];
		for (const rect of range.getClientRects()) {
			let x = rect.x - editorRect.x;
			let y = rect.y - editorRect.y;
			// Check if this x position is already used
			this.selRanges.push({
				x, y,
				w: rect.width,
				h: rect.height,
				start: false,
				end: false,
			});
		}
		sel.removeAllRanges(); // Clean up

		// ...existing code...
		const rects = Array.from(range.getClientRects())
			.filter(r => r.width > 0.5); // filter out zero-width rects

		// Merge rects by line (y position)
		const merged: SelRect[] = [];
		const tolerance = 2; // px, for line y alignment

		for (const rect of rects) {
			let x = rect.x - editorRect.x;
			let y = rect.y - editorRect.y;
			let found = false;
			for (const m of merged) {
				if (Math.abs(m.y - y) < tolerance && Math.abs(m.h - rect.height) < tolerance) {
					// Merge horizontally
					const minX = Math.min(m.x, x);
					const maxX = Math.max(m.x + m.w, x + rect.width);
					m.x = minX;
					m.w = maxX - minX;
					found = true;
					break;
				}
			}
			if (!found) {
				merged.push({
					x, y,
					w: rect.width,
					h: rect.height,
					start: false,
					end: false,
				});
			}
		}
		this.selRanges = merged;
		// ...existing code...

		/////// CURRENT IMPLEMENTATION
		// this.moveTo(0,0,this.getTextPart(startNode),startInd);

		// function createRect(x:number,y:number,w=10,h=10){
		// 	return {
		// 		x:x - editorRect.x,
		// 		y:y - editorRect.y,
		// 		w:0,
		// 		h:10,
		// 		start:false,
		// 		end:false
		// 	} as SelRect;
		// }
		// let cur = createRect(firstPos.x,firstPos.y);
		// this.selRanges.push(cur);

		// // let line = startNode as Node | undefined;
		// let dir = 1;
		// let lastY = firstPos.y;
		// let max = 200;
		// while(true){		
		// 	let curNode = this.getCurNode();
		// 	if(!curNode){
		// 		console.warn("couldn't get cur node");
		// 		break;
		// 	}
		// 	let charPos = this.getPos(curNode,this.si);
		// 	if(!charPos){
		// 		console.warn("no pos for cur char");
		// 		break;
		// 	}

		// 	// if(curNode != endNode){
		// 	// 	cur = createRect(charPos.x,charPos.y);
		// 	// 	this.selRanges.push(cur);
		// 	// 	continue;
		// 	// }

		// 	if(dir > 0 ? (charPos.y > lastY) : (charPos.y < lastY)){
		// 		cur = createRect(charPos.x,charPos.y);
		// 		this.selRanges.push(cur);
		// 	}

		// 	let tx = charPos.x - editorRect.x;
		// 	let ty = charPos.y - editorRect.y;
		// 	cur.w = Math.abs(tx-cur.x);
		// 	cur.h = charPos.height;
		// 	lastY = charPos.y;

		// 	if(curNode == endNode && this.si == endInd){
		// 		// console.log("end",endNode);
		// 		break;
		// 	}

		// 	// 
		// 	// if(curNode != endNode){
		// 		// this.moveBy(curNode.textContent!.length-1);
		// 		// this.moveTo(this.line,this.col,this.ref,this.si+1);

		// 		// let next = this.getTextPart(endNode);
		// 		// let curPart = this.getPartByElm(this.getCurElm());
		// 		// let lastPart = this.getPartByElm(next);
		// 		// if(curPart != lastPart) this.moveByWord(dir);
		// 		// else this.moveBy(dir);

		// 		// this.moveTo(0,0,next,0);
		// 	// }
		// 	this.moveBy(dir);

		// 	max--;
		// 	if(max < 0){
		// 		console.warn("max reached while building sel");
		// 		break;
		// 	}
		// }
		// if(this.selRanges.length == 1 && cur.w == 0){
		// 	this.selRanges = [];
		// 	let caret = this.getCaretElm();
		// 	if(caret) caret.classList.remove("sel-hide");
		// }
		// else{
		// 	let caret = this.getCaretElm();
		// 	if(caret) caret.classList.add("sel-hide");
		// }

		//////// OLD CODE:

		// while(true){
		// 	if(!line) break;

		// 	let linePart = this.getPartByElm(this.getTextPart(line));
		// 	if(!linePart){
		// 		console.warn("no line part found",line);
		// 		break;
		// 	}

		// 	let ind = dir > 0 ? linePart.text.length : 0;
		// 	if(dir > 0) if(line == endNode) ind = endInd;
		// 	let linePos = this.getPos(line,ind);
		// 	if(!linePos){
		// 		console.warn("no pos for end node");
		// 		break;
		// 	}

		// 	if(dir > 0 ? (linePos.y > lastY) : (linePos.y < lastY)){
		// 		let lineStartPos = this.getPos(line,dir > 0 ? 0 : linePart.text.length) ?? linePos;
		// 		cur = createRect(lineStartPos.x,lineStartPos.y);
		// 		this.selRanges.push(cur);
		// 		lastY = linePos.y;
		// 	}

		// 	let tx = linePos.x - editorRect.x;
		// 	let ty = linePos.y - editorRect.y;
		// 	cur.w = Math.abs(tx-cur.x);
		// 	cur.h = linePos.height;

		// 	if(line == endNode){
		// 		// console.log("end",endNode);
		// 		break;
		// 	}

		// 	// 
		// 	line = dir > 0 ? this.getNextNode(line) : this.getPrevNode(line);
		// }

		// range.collapse();
		// sel.removeAllRanges();
		// note.focusInp();

		// range = document.createRange();
		// range.setStart(startNode,startInd);
		// range.setEnd(endNode,endInd);
		// sel.addRange(range);

		// CLEAR THE REAL SELECTION BEHIND CUSTOM
		// sel.removeAllRanges();
		// note.focusInp();

		// REPOSITION
		// if(dir2 == -1){
		// 	this.moveTo(0,0,this.getTextPart(this.selEnd.node),this.selEnd.ind);
		// 	this.selRanges.reverse();
		// }

		this.noUpdateLastX = false;
		this.noUpdateSel = false;
		this.dontClearSel = false;

		this.updateSelCnt++;

		// fix direction afterwards
		// this.selStart.node = startNode;
		// this.selStart.ind = startInd;
		// this.selEnd.node = endNode;
		// this.selEnd.ind = endInd;
	}
	getPos(node: Node, ind: number) {
		// let sel = getSelection();
		// if(!sel) return;
		let range = document.createRange();
		let endInd = ind;
		if (node == this.getCurNode() && ind == this.si && this.keepLowerLine) endInd++;
		range.setStart(node, ind);
		let part = this.getPartByElm(this.getTextPart(node));
		range.setEnd(node, Math.min(endInd, part?.len ?? 0));
		// sel.addRange(range);
		return range.getBoundingClientRect();
	}
	moveBy(off = 1, fromKey = false) {
		// if(fromKey){
		if (this.hasSel() && !this.isSel && !this.dontClearSel) {
			this.clearSel(off > 0 ? 2 : off < 0 ? 1 : 0);
			this.updateLastX();
			return;
		}
		// }
		this.keepLowerLine = false;

		if (off < 0 && this.keepLowerLine) {
			off = 0;
			this.keepLowerLine = false;
			this.updatePos();
			return;
		}

		let tar = this.si;//+off;
		let cur = this.getTextNode(this.getCurElm());
		if (!cur) {
			return;
		}
		let curOg = cur;
		// let elm = this.getCurElm();

		let dir = off > 0 ? 1 : -1;
		let amt = Math.abs(off);

		// console.log(tar,off,dir,amt);

		while (amt > 0) {
			let text = cur.textContent ?? "";
			let tar2 = tar + amt * dir;
			if (tar2 == 0) {
				let left = this.getPrevNode(cur);
				let block1 = this.getTextBlock(left);
				let block2 = this.getTextBlock(cur);
				// console.log("GO TO 0",cur,block1,block2);
				if (block1 != block2) {
					tar = 0;
					amt = 0;
					this.keepZero = true;
					// console.log("STAY ZERO");
					continue;
				}
			}
			if (tar2 < 0) {
				let left = this.getPrevNode(cur);
				if (left) {
					tar = left.textContent!.length;
					// if(block1 != block2){
					// 	amt = 0;
					// 	this.keepZero = true;
					// }
					// else{
					amt = -tar2; // negate how much it is over and that's what's left
					if (this.isStartOfLine(this.getTextPart(cur))) if (this.si == 0) amt--;
					// if(this.si == 0) amt--;
					cur = left;
					// }
				}
				else { // we're at the left edge, no where to go
					tar = 0;
					amt = 0;
				}
				// this.keepZero = true;
			}
			else if (tar2 > text.length) {
				let right = this.getNextNode(cur);
				let block1 = this.getTextBlock(cur);
				let block2 = this.getTextBlock(right);
				// console.log("--->> MOVE INTO RIGHT",cur,right,block1,block2);
				if (right) {
					tar = 0;
					if (block1 != block2 && tar2 > text.length) {
						amt = 0;
						this.keepZero = true;
					}
					else amt = (tar2 - (text.length));
					cur = right;
				}
				else { // we're at the right edge, no where to go
					tar = text.length;
					amt = 0;
				}
			}
			else {
				tar = tar2;
				amt = 0; // we're good and finished
			}
			// tar += amt*dir;
		}

		// if(tar < 0){
		//     elm = this.getNextElm(-1);
		//     tar = this.getTextNode(elm).textContent!.length-1;
		// }
		// if(tar >= elm.textContent!.length){
		//     elm = this.getNextElm(1);
		//     tar = 0;
		// }

		// console.log("-- moving...",cur,tar);
		// let curPos = this.getPos(curOg,this.si);
		// let curY = this.y;
		this.moveTo(0, 0, this.getTextPart(cur), tar);
		// // let newPos = this.getPos(cur,tar);
		// let newY = this.y;
		// console.log("Y change",newY-curY);
		// if(dir < 0 && newY < curY){
		// 	console.warn("---- START OF LINE!!!");
		// 	this.keepLowerLine = true;
		// 	this.updatePos();
		// }
		// else if(dir > 0 && newY > curY){
		// 	console.warn("---- END OF LINE!!!");
		// 	this.moveBy(-1);
		// 	this.keepLowerLine = true;
		// 	this.updatePos();
		// }
		// ^^^^ -- TODO: still too buggy to really work yet

		this.updateLastX();

		// move for emoji -> probably should try to use the segmenter instead
		let codePoint = this.getPart(this.pid)?.text.charCodeAt(this.si);
		if (codePoint != null) {
			if (isHighSurrogate(codePoint)) {
				console.log("AT EMOJI START");
				// if(dir > 0) this.moveBy(1);
			}
			else if (isLowSurrogate(codePoint)) {
				console.log("AT EMOJI END");
				if (dir > 0) this.moveBy(1);
				else if (dir < 0) this.moveBy(-1);
			}
		}
	}
	getTextNode(elm: Element | Node | undefined): Node | undefined {
		if (!elm) return undefined;
		if (elm.nodeType == elm.TEXT_NODE) return elm as Node;
		return this.getTextNode(elm.childNodes[0]);
	}
	isEndOfLine() {
		let curElm = this.getCurElm();
		let cur = this.getPart(this.pid);
		if (!cur) return false; // or should this be true?

		let nextElm = this.getNextElm();
		let block1 = this.getTextBlock(curElm);
		let block2 = this.getTextBlock(nextElm);

		return (nextElm == null || block1 != block2) && cur.len == this.si;
	}
	isStartOfLine(elm?: Element) {
		let curElm = elm ?? this.getCurElm();
		// let cur = this.getPart(this.pid);
		if (!curElm) return false; // or should this be true?

		let lastElm = this.getNextElm(-1);
		let block1 = this.getTextBlock(curElm);
		let block2 = this.getTextBlock(lastElm);

		return (lastElm == null || block1 != block2) && this.si == 0;
	}
	moveRight() {
		// this.moveTo(this.line,this.col+1,this.ref);
		// this.si++;
		// this.updatePos();
		// console.log(this);

		if (ctrlKey) this.moveByWord(1);
		else this.moveBy(1);
	}
	moveByWord(dir = 1) {
		if (dir > 0) {
			if (this.isEndOfLine()) {
				this.moveBy(1);
				return;
			}
		}
		else {
			if (this.isStartOfLine()) {
				this.moveBy(-1);
				return;
			}
		}

		let curElm = this.getCurElm();
		let cur = this.getPartByElm(curElm);
		if (!cur) return;
		let text = cur.text;
		let tar = this.si; // starting index
		if (dir < 0) tar--; // since at si is the char to the right of the caret

		let max = 999;
		let checks = 0;
		let prevType = -2;
		while (max >= 0) {
			max--;
			if (dir > 0) {
				if (tar >= text.length) {
					let nextElm = this.getNextElm();
					let next = this.getPartByElm(nextElm);
					if (!next || !nextElm) break;

					let block1 = this.getTextBlock(curElm);
					let block2 = this.getTextBlock(nextElm);
					if (block1 != block2) break; // can't move across blocks...?

					curElm = nextElm;
					cur = next;
					text += cur.text;
				}
			}
			else {
				if (tar < 0) {
					let lastElm = this.getNextElm(-1);
					let last = this.getPartByElm(lastElm);
					if (!last || !lastElm) break;

					let block1 = this.getTextBlock(curElm);
					let block2 = this.getTextBlock(lastElm);
					if (block1 != block2) break; // can't move across blocks...?

					curElm = lastElm;
					cur = last;
					text = cur.text + text;
					tar += cur.len;
				}
			}

			let char = text[tar];
			if (checks != 0) { // skip the first one
				let type = getCharType(char);
				if (prevType == -2) prevType = type;
				else {
					if (type != prevType) {
						// we're done, we've hit something different
						break;
					}
				}
			}
			checks++;
			// console.log("check char",char);
			this.moveBy(dir);
			tar += dir;
		}
		if (max < 0) console.warn("EXCEEDED CHECK");
	}
	tmpMoveEnd(manual = false) {
		// this.moveTo(this.line,this.col+1,this.ref);
		// this.si++;
		// this.updatePos();
		// console.log(this);

		if (!manual) if (ctrlKey) {
			let curElm = this.getCurElm();
			let cur = this.getPartByElm(curElm);
			if (!cur) return;
			let text = cur.text;
			let tar = this.si; // starting index

			let max = 999;
			while (max >= 0) {
				max--;
				if (tar >= text.length) {
					let nextElm = this.getNextElm();
					let next = this.getPartByElm(nextElm);
					if (!next || !nextElm) break;

					let block1 = this.getTextBlock(curElm);
					let block2 = this.getTextBlock(nextElm);
					if (block1 != block2) break; // can't move across blocks...?

					curElm = nextElm;
					cur = next;
					text += cur.text;
				}

				let char = text[tar];
				console.log("check char", char);
				this.moveBy(1);
				tar++;
			}
			if (max < 0) console.warn("EXCEEDED CHECK");
		}
		else this.moveBy(1);
	}
	moveLeft() {
		// this.moveTo(this.line,this.col-1,this.ref);
		// this.moveTo(0,0,this.getNextElm(-1));
		if (ctrlKey) this.moveByWord(-1);
		else this.moveBy(-1);
	}
	moveUp() {
		// this.moveTo(this.line-1,this.col,this.ref);
		this.moveByVertical(-1);
	}
	moveDown() {
		// this.moveTo(this.line+1,this.col,this.ref);
		this.moveByVertical(1);
	}
	// tmpClearSel(){
	// 	let sel = getSelection();
	// 	if(!sel) return;
	// 	sel.removeAllRanges();
	// }
	moveByVertical(dir = 1) {
		// let sel = getSelection();
		// if(!sel) return;
		// this.tmpClearSel();

		this.disableUpdatePos();

		let list = [...document.querySelectorAll(".part")];
		let cur = this.getCurElm();
		let curInd = list.indexOf(cur);

		// let range = document.createRange();
		let curNode = this.getTextNode(cur)!;
		// console.log("set [1]:",this.si);
		// range.setStart(curNode,this.si);
		// range.setEnd(curNode,this.si);
		// sel.addRange(range);
		// let r0 = range.getBoundingClientRect();
		let r0 = this.getPos(curNode, this.si);

		// this.tmpClearSel();

		let tolerance = this.tolerance; // overlapping tolerance

		let cnt = 0;
		let ind = this.si;
		let lastInd = ind;
		// console.log("START",ind,cur);
		let hasGoneDownOnce = null as number | null;

		// this.keepZero = true;
		while (cnt < 999) {
			// range = document.createRange();

			let part = this.getPartByElm(cur);
			if (!part) {
				console.warn("uh no part????");
				break;
			}

			if (dir > 0) {
				if (ind > part.len) {
					lastInd = ind;
					ind = 0;
					curInd++;
					cur = list[curInd] as HTMLElement;
					if (!cur) {
						console.warn("reached end...", cnt);
						break;
					}
				}
			}
			else {
				if (ind < 0) {
					lastInd = ind;
					curInd--;
					cur = list[curInd] as HTMLElement;
					ind = (this.getPartByElm(cur)?.text ?? "").length - 1;
					if (!cur) {
						// console.warn("reached end (left)...",cnt);
						break;
					}
				}
			}

			let node = this.getTextNode(cur)!;
			// console.log("set [2]:",ind);
			// range.setStart(node,ind);
			// range.setEnd(node,ind);
			// sel.addRange(range);
			// let r = range.getBoundingClientRect();
			let r = this.getPos(node, ind);

			// console.log("TB",r0.bottom,r.top);
			if (
				dir > 0 ? (r.top > r0.bottom - tolerance)
					: (r.bottom < r0.top + tolerance)
			) {
				// console.log("FOUND!!!!!",cnt);

				// vvv - still working on this (works but only with caretpositionfrompoint for now)
				if (hasGoneDownOnce != null && (
					dir > 0 ? (r.top > hasGoneDownOnce - tolerance)
						: (r.bottom < hasGoneDownOnce + tolerance)
				)) {
					// console.log("GO TO END OF THIS LINE (TOO FAR)");
					// this.moveTo(0,0,cur,ind,true);
					if (document.caretPositionFromPoint) {
						let pos = document.caretPositionFromPoint(this.lastX, r.top + r.height / 2);
						if (pos) {
							// console.log("___GOT TO CARET");
							this.moveTo(0, 0, this.getTextPart(pos.offsetNode), pos.offset, true);
							if (!this.isStartOfLine()) {
								this.moveBy(-1);
								let pos1 = this.getPos(this.getCurNode()!, this.si);
								this.moveBy(1);
								let pos2 = this.getPos(this.getCurNode()!, this.si);

								let dx1 = Math.abs(pos1.x - this.lastX);
								let dx2 = Math.abs(pos2.x - this.lastX);
								if (dx1 < dx2) {
									this.moveBy(-1);
								}
							}
						}
					}
					this.updateSel();
					this.enableUpdatePos();
					this.updatePos();
					return;
				}
				hasGoneDownOnce = dir > 0 ? r.top : r.bottom;

				// if(r.left+r.width/2 > r0.left+r0.width/2){
				if (
					dir > 0 ? (r.left + r.width / 2 > this.lastX)
						: (r.left + r.width / 2 < this.lastX)
				) {
					// console.log("___REG MOVE");
					this.moveTo(0, 0, cur, ind + (dir > 0 ? 0 : 1), true);
					// this.moveTo(0,0,cur,lastInd,true);
					this.enableUpdatePos();
					this.updatePos();
					return;
				}
			}

			lastInd = ind;
			ind += dir;
			cnt++;
		}
		this.updateSel();
		this.keepZero = false;
		this.enableUpdatePos();
		this.updatePos();
		// console.log("REACHED LIMIT...",cnt);
	}
	getPartSpan(pid: number) {
		return document.querySelector(`.part[pid="${pid}"]`);
	}
	getPart(pid: number) {
		// return document.querySelector(`.part[pid="${pid}"]`);
		return this.note.partMap.get(pid);
	}
	getPartByElm(elm: Element | undefined) {
		if (!elm) return;
		let p = this.note.partMap.get(parseInt(elm.getAttribute("pid") ?? "-1"));
		if (p?.note != this.note) return; // not part of this note
		return p;
	}

	// 
	removeFromSel() {
		let cur = this.getCurNode();
		let curPart = this.getPart(this.pid);
		if (!cur || !curPart) return null;
		// let text = curPart.text;

		if (!this.selStart || !this.selEnd) return;

		this.dontClearSel = true;

		let res = this.getSelEnds();
		if (!res) return;
		let anchorNode = res.startNode;
		let anchorOffset = res.startInd
		let focusNode = res.endNode;
		let focusOffset = res.endInd;

		// let sel = getSelection();
		let moveUps = [] as {
			lastBlock: Block<any>,
			parts: B_TextPart[]
		}[];
		// if(sel && sel.rangeCount != 0 && !sel.isCollapsed){
		if (this.hasSel()) {
			let list = [...this.note.getEditor().querySelectorAll(".part")];

			let left = Math.min(anchorOffset, focusOffset);
			let right = Math.max(anchorOffset, focusOffset);
			// 

			let startPart = this.getTextPart(anchorNode);
			let endPart = this.getTextPart(focusNode);
			let leftPart = startPart;
			let rightPart = endPart;
			// console.log("1",startPart,endPart);
			if (startPart && endPart) {
				let startInd = list.indexOf(startPart);
				let endInd = list.indexOf(endPart);

				let left2 = anchorOffset;
				let right2 = focusOffset;

				let temp2 = new Map<number, number>();
				temp2.set(startInd, left2);
				temp2.set(endInd, right2);

				// if(endInd < startInd){
				// 	let tmp = endInd;
				// 	let tmpPart = rightPart;
				// 	endInd = startInd;
				// 	startInd = tmp;
				// 	rightPart = leftPart;
				// 	leftPart = tmpPart;

				// 	tmp = right2;
				// 	right2 = left2;
				// 	left2 = tmp;
				// }

				let startBlock = this.getPartByElm(leftPart)?.parent!;

				let lastBlock = this.getPartByElm(list[startInd])?.parent;
				if (!lastBlock) {
					this.dontClearSel = false;
					return;
				}
				if (startInd != endInd) {
					let node = this.getPartByElm(list[startInd]);
					if (node) {
						let text = node.text ?? "";
						node.text = text.substring(0, left2);
					}
				}
				for (let i = startInd + 1; i < endInd; i++) {
					let node = this.getPartByElm(list[i]);
					if (node) {
						node.text = "";
						let thisPart = this.getPartByElm(list[i]);
						let newBlock = thisPart?.parent;
						console.log("TESTING BLOCK:", list[i]);
						// vvvv - almost there but it's a little buggy when sel across lines
						if (newBlock != lastBlock && lastBlock) {
							// console.warn("::: START OF LINE SHIFT UP");
							// this.cursorDelete();
							moveUps.push({ lastBlock: startBlock, parts: [...(node.parent as B_Text)!.getChildren()] as B_TextPart[] });
							console.log("---- move up");
							// let list2 = [...node.parent.parts];
							// for(const p of list2){
							// 	p.moveToEnd(lastBlock);
							// }
						}
						lastBlock = newBlock;
					}
				}
				if (startInd != endInd) {
					let node = this.getPartByElm(list[endInd]);
					if (node) {
						let text = node.text ?? "";
						node.text = text.substring(right2);

						// SHIFT UP
						let curBlock = node?.parent;
						console.log("TEST SHIFT UP", curBlock != lastBlock, !!lastBlock, this.note.lines.indexOf(curBlock!), this.note.lines.indexOf(lastBlock!));
						// if(curBlock != lastBlock && lastBlock){
						// 	console.warn("::: START OF LINE SHIFT UP");
						// 	let list2 = [...node.parent.parts];
						// 	for(const p of list2){
						// 		p.moveToEnd(lastBlock);
						// 	}
						// 	// moveUps.push({lastBlock:startBlock,parts:[...node.parent.parts]});
						// }
						if (curBlock != lastBlock && lastBlock) {
							console.warn("::: START OF LINE SHIFT UP");
							let list2 = [...(node.parent as B_Text)!.getChildren()];
							for (const p of list2) {
								// p.moveToEnd(lastBlock); // V6
							}
							// moveUps.push({lastBlock:startBlock,parts:[...node.parent.parts]});
						}
					}

					// 
					this.moveTo(0, 0, list[startInd] as HTMLElement, temp2.get(startInd), true);
				}
				else {
					// if it's within the same part
					console.log(anchorOffset, focusOffset);
					let text = curPart.text;
					curPart.text = text.substring(0, left) + text.substring(right);
					this.moveTo(0, 0, list[startInd] as HTMLElement, left, true);
				}

				// console.log("______ MOVE UPS:",moveUps.length);
				// for(const mu of moveUps){
				// 	console.log("------_SET",mu.parts.length);
				// 	for(const p of mu.parts){
				// 		console.log("MOVE",p.pid,this.getPartSpan(p.pid));
				// 		// p.moveToEnd(mu.lastBlock);
				// 	}
				// }

				// if(startInd != endInd){
				// sel?.collapse(null,0);
				this.dontClearSel = false;
				this.clearSel(); // ????????

				curPart = this.getPart(this.pid);
				if (curPart) {
					// text = curPart.text;
					// text = text.substring(0,this.si) + addText + text.substring(this.si);
					// curPart.text = text;
					// this.moveBy(addText.length);
				}
				// this.clearSel();
				this.updatePos();
				return true;
				// }
			}
			this.dontClearSel = false;
			this.clearSel();
			this.updatePos();
			return true;
		}
		this.dontClearSel = false;
		this.clearSel();
		this.updatePos();
		return false;
	}
	add(addText?: string) {
		if (!addText) return;
		this.dontClearSel = true;

		let cur = this.getCurNode();
		let curPart = this.getPart(this.pid);
		if (!cur || !curPart) {
			this.dontClearSel = false;
			return;
		}

		let text = curPart.text;

		// remove selection first
		this.removeFromSel();

		this.dontClearSel = false;

		curPart = this.getPart(this.pid); // just in case (if it changed)
		if (!curPart) {
			console.warn("lost current part when deleting selection before adding");
			this.dontClearSel = false;
			return;
		}
		text = curPart.text;
		text = text.substring(0, this.si) + addText + text.substring(this.si);
		curPart.text = text;
		this.moveBy(addText.length);
	}
	cursorBackspace(word = false) {
		this.removeText(-1, word);
	}
	cursorDelete(word = false) {
		this.removeText(1, word);
		this.updatePos(); // the cursor seems to shift slightly in it's place so this is here to fix that
	}
	removeText(dir = -1, word = false) {
		let wasSel = this.removeFromSel();
		if (!wasSel) {
			let sel = getSelection();
			if (!sel) return;
			this.clearSel();

			// let range = document.createRange();
			let curNode = this.getCurNode();
			if (!curNode) return;

			let startNode = curNode;
			let startInd = this.si;
			if (!word) this.moveBy(dir);
			else this.moveByWord(dir);

			curNode = this.getCurNode();
			if (!curNode) {
				this.clearSel();
				return;
			}

			this.clearSel();
			// console.log(startNode,startInd,curNode,this.si);
			// range.setStart(curNode,this.si);
			// range.setEnd(startNode,startInd);
			// if(range.collapsed){
			// 	range.setStart(startNode,startInd);
			// 	range.setEnd(curNode,this.si);
			// }

			// sel.addRange(range);

			this.setSelection(curNode, this.si, startNode, startInd);

			// 
			this.removeFromSel();
		}
	}
	setSelection(startNode: Node, startInd: number, endNode: Node, endInd: number) {
		this.clearSel();
		this.startSel(startNode, startInd);
		this.selEnd = {
			node: endNode,
			ind: endInd
		};
	}
	// /**
	//  * @deprecated
	//  */
	// createTmpSelRange(node?:Node,ind?:number){
	// 	let sel = getSelection();
	// 	if(!sel) return;
	// 	// this.clearSel();
	// 	sel.removeAllRanges(); // YOU NEED TO MANUALLY CALL UPDATE SEL AT THE END OF YOUR METHOD

	// 	let curNode = node ?? this.getCurNode();
	// 	if(!curNode) return;

	// 	let tar = ind ?? this.si;

	// 	let range = document.createRange();
	// 	range.setStart(curNode,tar);
	// 	range.setEnd(curNode,tar);
	// 	sel.addRange(range);

	// 	return range;
	// }

	/**
	 * 
	 */
	cursorHome() {
		this.moveHomeEnd(-1);
	}
	tolerance = 4;
	cursorEnd() {
		this.moveHomeEnd(1);
	}
	moveHomeEnd(dir = 1) { // 1: end, -1: home
		let curPart = this.getPart(this.pid);
		if (!curPart) return;

		this.disableUpdatePos();

		let parts = (curPart.parent as B_Text)!.getChildren();

		let max = 999;
		while (max >= 0) {
			max--;

			// let startRange = this.createTmpSelRange();
			// if(!startRange) break;
			// let startRect = startRange.getBoundingClientRect();
			let startRect = this.getPos(this.getCurNode()!, this.si);
			this.moveBy(dir);
			// let endRange = this.createTmpSelRange();
			// if(!endRange) break;
			// let endRect = endRange.getBoundingClientRect();
			let endRect = this.getPos(this.getCurNode()!, this.si);

			if (
				dir > 0 ? (endRect.top > startRect.bottom - this.tolerance)
					: (endRect.bottom < startRect.top + this.tolerance)
			) {
				this.moveBy(-dir);
				this.updateSel();
				// 
				this.enableUpdatePos();
				this.updatePos();
				return;
			}

			curPart = this.getPart(this.pid);
			if (!curPart) break;
			let partInd = parts.indexOf(curPart);
			if (dir > 0) {
				if (!parts[partInd + 1] && this.si >= curPart.len) break;
			}
			else {
				if (!parts[partInd - 1] && this.si <= 0) break;
			}
		}
		// console.warn("EXCEEDED");
		this.updateSel();

		// 
		this.enableUpdatePos();
		this.updatePos();
	}
	newLineBelow(focusIn = true) {
		let curPart = this.getPart(this.pid);
		if (!curPart) return;
		let ind = this.note.lines.indexOf(curPart.parent!);
		if (ind == -1) {
			console.warn("current block not in this note...?");
			return;
		}
		let line = new B_Text(undefined);
		// let part = new B_TextPart(curPart.parent,"bob");
		let part = new TB_Text(curPart.parent, "");
		// line.parts = [part];
		line.addChild(part);
		this.note.lines.splice(ind + 1, 0, line);

		nextTick(() => {
			let tarElm = this.getPartSpan(part.pid);
			if (!tarElm) {
				console.warn("failed to make new target text part");
				return;
			}
			this.keepZero = true;
			this.moveTo(0, 0, tarElm as HTMLElement, 0);
		});
	}
}

setInterval(()=>{
	// let n = cursor.note;
	// if(!n) return;
	// n.calcChunkRange();

	cursor.runCtx();
},100);

type WalkBlocksRet = "accept" | "reject" | "ignore";

export class Note extends Block<Block<any>> implements FileOpenable {
	constructor() {
		super(undefined);
		this.noteId = Note._noteId++;
		this.hist = shallowReactive(new Hist(this));
		// this.hist = new Hist(this);

		this._note = this;
	}
	ws?: Workspace;
	// path: string = "";
	file?: OpenedFile<Note>;

	_dontAllowCursor = false;
	isReadonly(){
		if(this.ws){
			if(this.ws instanceof RemoteWorkspace){
				return !this.ws.perm.edit;
			}
		}
		return false;
	}
	canEdit(){
		return !this.isReadonly();
	}

	onFileSelected(){
		if(cursor.note?.noteId != this.noteId) return;

		setTimeout(()=>{
			this.mainInp?.focus(); // <-- make sure to focus main inp when this file is selected, not necessarily mounted
		},0);
	}
	onFileClosed(){
		
	}

	get path(){
		return this.file?.path ?? "unnamed.umm";
	}

	getFileName() {
		return resolvePath(this.path)[1];
	}
	getFilePath() {
		return resolvePath(this.path)[0];
	}

	get scrollX(){
		return this.getEditorCont()?.scrollLeft ?? 0;
	}
	get scrollY(){
		return this.getEditorCont()?.scrollTop ?? 0;
	}
	scrollBy(ops:ScrollToOptions){
		let cont = this.getEditorCont();
		if(!cont) return;
		cont.scrollBy(ops);
	}
	getScrollTopEdge(){
		let cont = this.getEditorCont();
		if(!cont) return 0;
		return cont.offsetTop;
	}
	getScrollBottomEdge(){
		let cont = this.getEditorCont();
		if(!cont) return innerHeight; // <-- should this be the default or 0?
		return cont.offsetTop + cont.offsetHeight - this.bottomScrollPadding;
		// return cont.offsetTop + cont.scrollHeight;
	}
	getScrollBottom(){
		let cont = this.getEditorCont();
		if(!cont) return innerHeight; // <-- should this be the default or 0?
		return cont.scrollTop + cont.offsetHeight - this.bottomScrollPadding;
		// return cont.offsetTop + cont.scrollHeight;
	}
	_bottomScrollPadding = 200;
	get bottomScrollPadding(){
		if(cursor.note?.noteId == this.noteId && cursor.dragging) return 0;
		return this._bottomScrollPadding;
	}

	hist:Raw<Hist>;

	chunkS = 20;
	chunkE = 30;
	calcChunkRange(){
		return;
		// let tol = 50;
		
		// let sR:DOMRect|undefined;
		// // do{
		// while(true){
		// 	if(this.chunkS < 0){
		// 		this.chunkS = 0;
		// 		break;
		// 	}
		// 	let startB = this.lines[this.chunkS];
		// 	sR = startB.getElm()?.getBoundingClientRect();
		// 	if(!sR){
		// 		console.warn("invalid, failed to find sR");
		// 		return;
		// 	}

		// 	if(sR.y > tol){
		// 		this.chunkS--;
		// 	}
		// 	else if(sR.bottom < tol){
		// 		this.chunkS++;
		// 	}
		// 	else{
		// 		console.log("done");
		// 		break;
		// 	}
		// }
		// while(true);
		// while(this.chunkS > 0 && sR && sR.y > tol);
	}
	// chunkE = 3;
	// changeR = 3;

	async clear(addFirstLine=true) {
		this.lines.splice(0, this.lines.length);
		if (cursor.note == this) cursor.clearSel(true);

		this.blockMap.clear();
		this.partMap.clear();

		if(addFirstLine){
			let b = createBlankTextBlock(this, zws);
			this.lines.push(b);
			await b.focusStart();
		}
	}

	// saved = false;
	// get saved(){
	// 	return this.file?.saved ?? false;
	// }
	// set saved(v:boolean){
	// 	if(!this.file) return;
	// 	this.file.saved = v;
	// }
	applyAction(simpleType:string){
		// console.log(":: applied action:",simpleType);
		if(this.file){
			this.file.saved = true; // <-- vvv - actually that wasn't the whole story, turns out in some places it gets set to false without reactivity and so doing it here makes no difference, this forces a change
			this.file.saved = false; // <-- the whole reason for the loss of reactivity on new files when editing them was because this was doing this.saved = false and "cursor" is only shallowReactive, this.file is reactive
			setFileSaved(this.file,false);
		}
	}

	/**
	 * Get a string of all the text in the note (not necessarily in order)
	 * 
	 * for debugging
	 */
	getStr(includeZ = true) {
		let str = "";

		for (const [pid, p] of this.partMap) {
			str += p.text;
		}

		if (!includeZ) str = str.replace(/\u200B/g, "");

		return str;
	}

	getId(): string {
		return "note";
	}

	lines = reactive([] as Block<any>[]);
	// cursor = reactive(new Cursor(0,0,0,0,undefined));
	editor?: HTMLElement;
	editorCont?: HTMLElement;

	customBID: number | undefined = undefined;
	customPID: number | undefined = undefined;

	blockI = 0;
	partI = 0;
	blockMap = reactive(new Map<number, Block<any>>);
	partMap = reactive(new Map<number, B_TextPart>());

	_loopParts(dir=1,b: Block<any> | undefined){
		let iter = 0;

		let loop = (dir=1,b: Block<any> | undefined): B_TextPart | undefined => {
			iter++;
			if (!b) return;
			if (b instanceof B_TextPart){
				if(b._text.length != 0){ // <-- sometimes there could be problems with this maybe?
					return b;
				}
			}
			let list = b.getChildren();
			let start = 0;
			if(dir == -1) start = list.length-1;
			for (let i = start; dir == 1 ? (i < list.length) : (i >= 0); i += dir) {
				let c = list[i];
				let v = loop(dir,c);
				if (v) return v;
			}
		};

		return loop(dir,b);
	}
	walkBlocks(dir=1,root: Block<any> | undefined, f:(b:Block<any>,par:Block<any>,data:any)=>WalkBlocksRet,after?:(b:Block<any>,par:Block<any>)=>void){
		let arr:Block<any>[] = [];
		
		let loop = (dir=1,b: Block<any> | undefined, par:Block<any>, data:any): B_TextPart | undefined => {
			if (!b) return;
			// if (b instanceof B_TextPart){
			// 	if(b._text.length != 0){ // <-- sometimes there could be problems with this maybe?
			// 		return b;
			// 	}
			// }

			let res = f(b,par,data);
			if(res == "reject") return;
			if(res == "accept"){
				if((b instanceof Note)) arr.push(b);
			}
			
			let list = b.getChildren();
			let start = 0;
			if(dir == -1) start = list.length-1;
			for (let i = start; dir == 1 ? (i < list.length) : (i >= 0); i += dir) {
				let c = list[i];
				let v = loop(dir,c,b!,{...data});
				if (v) return v;
			}

			after?.(b,par);
		};

		loop(dir,root,undefined!,{});

		return arr;
	}
	getFirstPart(){
		return this._loopParts(1,this);
	}
	getLastPart(){
		return this._loopParts(-1,this);
	}

	getChildren(): Block<any>[] {
		return this.lines;
	}

	getBlockByElm(elm: HTMLElement) {
		if(elm.nodeType == document.TEXT_NODE) elm = elm.parentElement as HTMLElement;
		if (!elm) return;
		if(elm.classList.contains("editor")) elm = elm.parentElement as HTMLElement;
		if (elm.classList.contains("test-editor") && elm.classList.contains("note-" + this.noteId)) return this;
		if (!this.getEditor().contains(elm)) {
			// console.warn("doesn't contain [1]",elm);
			return; // has to be part of this note
		}
		let bid: string | null = null;
		while (!bid && elm) {
			bid = elm.getAttribute("data-bid");
			elm = elm.parentElement as HTMLElement;
		}
		if (!bid) return;
		let b = this.blockMap.get(parseInt(bid));
		// if(b?.note != this) return; // has to be part of this note
		return b;
	}
	getPartByElm(elm: HTMLElement) {
		if (!elm) return;
		if (!this.getEditor().contains(elm)) {
			// console.warn("doesn't contain [2]",elm);
			return; // has to be part of this note
		}
		let pid: string | null = null;
		while (!pid && elm) {
			pid = elm.getAttribute("pid");
			elm = elm.parentElement as HTMLElement;
		}
		if (!pid) return;
		return this.partMap.get(parseInt(pid));
	}
	getPartByNode(node?: Node | HTMLElement) {
		if (!node) return;
		if (!this.getEditor().contains(node)) {
			// console.warn("doesn't contain [3]",node);
			return; // has to be part of this note
		}
		// let pid = (node.nodeType == document.ELEMENT_NODE ? null : node.parentElement?.parentElement?.getAttribute("pid"));
		let pid = node.parentElement?.parentElement?.getAttribute("pid");

		if (!pid) {
			let elm = (node instanceof HTMLElement ? node : node.parentElement);
			while (!pid && elm) {
				pid = elm.getAttribute("pid");
				elm = elm.parentElement;
			}
		}

		if (!pid) return;
		return this.partMap.get(parseInt(pid));
	}

	// comp = markRaw(Empty);
	comp = undefined!;

	getEditor() {
		if (!this.editor) this.editor = document.querySelector(`.editor.editor-${this.noteId}`)! as HTMLElement;
		this.mainInp = this.editor?.parentElement?.querySelector(".note-main-inp") as HTMLInputElement;
		// if(!this.editor){
		// 	let d = document.createElement("div");
		// 	this.editor = d;
		// 	console.log(d);
		// 	return d;
		// }
		return this.editor!;
	}
	getEditorCont(){
		if(this.editorCont) return this.editorCont; // <-- just caching it bc it'll be retrieved a lot
		let cont = this.getEditor().parentElement ?? undefined;
		while(cont && !cont.classList.contains("editor-cont")){
			cont = cont.parentElement ?? undefined;
		}
		this.editorCont = cont;
		return cont;
	}

	static _noteId = 0;
	noteId = -1;

	mainInp?: HTMLInputElement;
	focusInp() {
		// this.mainInp?.blur();
		// this.mainInp?.focus();
	}
	focusInp2() {
		let sel = getSelection();
		if (!sel) return;
		if (!sel.isCollapsed && sel.anchorNode && sel.focusNode) { // <-- double click to select logic
			// console.log("sel changed",sel?.toString(),sel.anchorNode,sel.anchorOffset,sel.focusNode,sel.focusOffset);
			let text = sel.toString();
			// console.log("------");
			// console.log(sel.anchorNode,sel.focusNode);
			// console.log("text",text);

			let startPart = this.getPartByNode(sel.anchorNode);
			let startSi = sel.anchorOffset;
			// console.log("anchor",sel.anchorNode,sel.anchorOffset,sel.anchorNode.textContent?.length,sel.anchorNode.textContent);
			if (!startPart && sel.anchorNode.nodeType == document.ELEMENT_NODE) {
				let block = this.getBlockByElm(sel.anchorNode as HTMLElement);
				console.log("block [s]", block);
				if (block) {
					let p2 = block.getFirstChild();
					while (p2 && !(p2 instanceof B_TextPart)) p2 = p2.getFirstChild();
					if (p2 && p2 instanceof B_TextPart) {
						startPart = p2;
						startSi = 0;
					}
				}
			}

			let endPart = this.getPartByNode(sel.focusNode);
			let endSi = sel.focusOffset;
			// console.log("focus",sel.focusNode,sel.focusOffset,sel.focusNode.textContent?.length,sel.focusNode.textContent);
			if (!endPart && sel.focusNode.nodeType == document.ELEMENT_NODE) {
				let block = this.getBlockByElm(sel.focusNode as HTMLElement);
				console.log("block [e]", block);
				if (block?.getPrevious()) block = block.getPrevious();
				if (block) {
					// let p2 = block.getFirstChild();
					let p2 = block.getLastChild();
					while (p2 && !(p2 instanceof B_TextPart)) p2 = p2.getLastChild();
					if (p2 && p2 instanceof B_TextPart) {
						endPart = p2;
						endSi = p2.len;
					}
				}
			}
			// else if(sel.focusNode.nodeType == document.ELEMENT_NODE){
			// 	// endSi = endPart?.len ?? 0;
			// 	endPart = endPart?.getNext() as B_TextPart;
			// 	endSi = 0;
			// }

			// console.log(startPart,endPart,startSi,endSi); // DEBUG

			// in some cases the offsets are too large and get screwed up with TB_Icon2 so here's some clamps -- fixes the problem by making the selection never happen essentially, in the case of double clicking to select on the right side of a TB_Icon2
			startSi = Math.min(startSi, startPart?.len ?? 0);
			endSi = Math.min(endSi, endPart?.len ?? 0);


			if (startPart && endPart) {
				cursor.startPart = startPart;
				cursor.startSi = startSi;
				cursor.part = endPart;
				cursor.si = endSi;
				// console.log("set",cursor.startPart.getSpan(),cursor.startSi,cursor.part.getSpan(),cursor.si); // DEBUG
				cursor.saveSel();
				cursor.dontFocusCursor = true;
				cursor.moveToCursor();
				cursor.dontFocusCursor = false;
			}
		}

		if(document.activeElement != this.mainInp){
			this.mainInp?.blur();
			this.mainInp?.focus({ preventScroll: true }); // <-- this if check is new here to hopefully prevent max call stack exceeded errors -- update: not sure if it makes any difference but it'll keep it for now
		}
	}

	// 

	getFirstChild(): Block<any> | undefined {
		return this.lines[0];
	}
	getLastChild(): Block<any> | undefined {
		return this.lines[this.lines.length - 1];
	}
	getNextChild(child: Block<any>): Block<any> | undefined {
		let ind = this.lines.indexOf(child);
		return this.lines[ind + 1];
	}
	getPreviousChild(child: Block<any>): Block<any> | undefined {
		let ind = this.lines.indexOf(child);
		return this.lines[ind - 1];
	}
	getChildIndex(child: Block<any>): number {
		return this.lines.indexOf(child);
	}

	removeChild(child: Block<any>): void {
		let ind = this.getChildIndex(child);
		if (ind != -1){
			this.removeBlock(child);
			this.lines.splice(ind, 1);
		}
	}

	// 
	removeBlock(block: Block<any>) {
		this.blockMap.delete(block.bid);
		if(block instanceof B_TextPart) this.partMap.delete(block.pid);
		if (!block.dontCallRemoveSelf) block.onRemoveSelf();
	}

	// 
	addAfter(part: Block<any>, ...newPart: Block<any>[]) {
		newPart = super.addAfter(part,...newPart);

		let ind = this.getChildIndex(part);
		if (ind != -1) this.lines.splice(ind + 1, 0, ...newPart);
		else this.lines.push(...newPart);

		this.onPostAdded_after(part,...newPart);
		// return this.lines.slice(ind+1,ind+1+newPart.length);

		return newPart;
	}
	addBefore(part: Block<any>, ...newPart: Block<any>[]) {
		newPart = super.addBefore(part,...newPart);

		let ind = this.getChildIndex(part);
		if (ind != -1) this.lines.splice(ind, 0, ...newPart);
		else this.lines.push(...newPart);

		this.onPostAdded_before(part,...newPart);

		return newPart;
	}

	onChildWasRemoved<E>(child: E, i: number): void {
		if (this.getChildrenLength() == 0) {
			// let t = createBlankTextBlock(this);
			// this.lines.push(t);
			this.addChild(createBlankTextBlock(this));
		}
	}

	getElm(): HTMLElement | null | undefined {
		return this.getEditor();
	}

	// SERIALIZE for saving
	async serializeNote() {
		let o = {} as SerializedNote;

		// quick v1
		await this.serialize_quickV1(o);
		// 

		return o;
	}
	async serialize_quickV1(o: SerializedNote) {
		o.meta = {
			v: 0,
		};
		o.data = {
			blocks: {},
			order: this.lines.map(v => v.bid)
			// tree:{}
		};
		let start = performance.now();

		// SAVE STRUCTURE (TREE)
		// let scan = async (lvl:Record<number,BlockCommonSerializedData>,b:Block<any>)=>{
		// 	let context:SerializeContext = {
		// 		v:1,
		// 		base:undefined
		// 	};
		// 	lvl[b.bid] = await b.serializeBase(context);

		// 	let children = b.getChildren();
		// 	if(children.length == 0) return;

		// 	let newLvl = {};
		// 	lvl[b.bid].c = newLvl;
		// 	for(const c of children){
		// 		await scan(newLvl,c);
		// 	}
		// };
		// for(const l of this.lines){
		// 	await scan(o.data.blocks,l);
		// }

		// SAVE FLAT
		for (const [bid, b] of this.blockMap) {
			if(b.isEmptyAndRemovable()) continue; // <-- skip if it's effectively empty
			let context: SerializeContext = getBaseSerializeCtx();
			o.data.blocks[bid] = await b.serializeBase(context);
		}

		// reference validity check -- check to ensure that all referenced blocks are defined and exist
		for (const bid of o.data.order) {
			if (!o.data.blocks[bid]) {
				console.error("[1] missing from order", bid);
			}
		}
		for (const bid in o.data.blocks) {
			let b = o.data.blocks[bid];
			if ("c" in b && b.c) for (const c_bid of b.c) {
				if (!o.data.blocks[c_bid]) {
					console.error("[2] missing from children", b, bid, c_bid);
				}
			}
		}


		console.log("time", performance.now() - start);

		return o;
	}
	async parseNote(data: SerializedNote) {
		// let n = new Note();
		let n = this;
		// clear itself...

		cursor.attachToNote(n); // do we or should we have this here?

		n.lines.splice(0, n.lines.length);
		cursor.clearSel(true);
		this.blockI = 0;
		this.partI = 0;
		this.blockMap.clear();
		this.partMap.clear();

		// quick v1
		let run = async (parent: Block<any>, bid: number, bdata: CommonSerializedData | undefined) => {
			if (!bdata) {
				console.warn("null object passed to parse", bid);
				return;
			}
			let id = "";

			if ("_" in bdata) {
				id = bdata._;
			}
			else {
				id = bdata._p;
			}

			let reg = blockReg.get(id);
			if (!reg) {
				console.warn("couldn't find in block reg", id);
				return; // failed
			}
			// let o = Object.create(reg) as Block<any>;
			// let o = new reg(undefined);
			this.customBID = bid;
			let o = new reg(parent);
			let ctx: ParseContext = {
				v: 1,
				base: bdata
			};
			let res = await o.parse(parent, ctx, bdata.d ?? {}); // only the specific data coming through, maybe i'll put the full data on the ctx obj
			if (!res) console.warn("parse failed...");

			if (res) {
				// o.bid = bid;
				// this.blockMap.set(o.bid,o); // <-- should already be done above now with customBID
				this.blockI = o.bid + 1; // TODO: maybe?

				if ("_" in bdata) {
					if (bdata.c) {
						for (const bid of bdata.c) {
							let o2 = await run(o, bid, data.data.blocks[bid]);
							if (o2) {
								if (o instanceof B_Text) { // TODO: hardcoded for now
									// o.parts.push(o2 as B_TextPart);
									o2.parent = o;
									o.addChild(o2);
								}
								else if (o instanceof B_Image) {
									o2.parent = o;
									// o.setCaption(o2 as B_Text);
									o.addChild(o2);
								}
								else if (o instanceof B_TableCell) {
									o2.parent = o;
									o.addChild(o2);
								}
								else if (o instanceof B_Table) {
									o2.parent = o;
									o.addChild(o2);
									// for (let y = 0; y < o.h; y++) {
									// 	let row = o.cells[y];
									// 	if (row.length == o.w) continue;
									// 	row.push(o2 as B_TableCell);
									// 	break;
									// }
								}
								else{
									o2.parent = o;
									o.addChild(o2);
								}
							}
							else {
								console.error("failed to properly create sub block", bdata, bid);
							}
						}
					}
				}
				else {
					// let p = o as B_TextPart;
					// p.pid = this.partI++;
					// this.partMap.set(p.pid,p); // <-- should hopefully already be being done above
				}
			}

			if(o.isEmptyAndRemovable()){
				console.warn("found and skipped empty block",o);
				// await wait(1000);
				return; // <-- if it's properly empty after loading it's children, then don't actually use it in the final loaded version
			}

			return o;
		};
		for (const bid of data.data.order) {
			let bdata = data.data.blocks[bid];
			let o = await run(this, bid, bdata);
			if (o) this.lines.push(o);
			else {
				console.error("FAILURE TO properly create block", bdata, bid);
			}
		}
		// 

		if (n.lines.length == 0) {
			let b = createBlankTextBlock(n, zws);
			b.parent = this;
			n.lines.push(b);
			await b.focusStart();
		}
		else {
			let goToEnd = false;

			if(!goToEnd){
				let firstP = this.getFirstPart();
				await firstP?.focusFirstPart();
			}
			else{
				let lastP = this.getLastPart();
				if(lastP){
					await lastP.focusFirstPart(undefined,true);
					// setTimeout(()=>{
					// 	cursor.moveToCursor(); // <-- this part is just for the auto scrolling
					// },1);
				}
				else{
					let firstP = this.getFirstPart();
					await firstP?.focusFirstPart();
					// cursor.moveToCursor();
					// let firstP = this.partMap.get(this.partMap.keys().next().value ?? 0);
					// firstP?.focus(); // <-- focus start of note
				}
			}

			// let lastP = this.partMap.get(this.partI-1);
			// if(lastP) lastP.focus();
			// await (n.lines[0] as B_Text).focusStart(); // TODO: for now
		}

		await this.hist.savePreStates();
		this.postInit();

		this.hist.started = true; // ok now it's ready listen for some actions

		return n;
	}

	async serialize(c: SerializeContext) {
		return {};
	}
	async parse(parent: Block<any>, c: ParseContext, data: any) { return true }

	// 

	skipOnChildRemoved = false;

	postInit(){
		// for(const line of this.lines){
		// 	if(line.indent != 0){
		// 		// line._updateIndentInfo();
		// 		break;
		// 	}
		// }
	}
}

export type SerializeContext = {
	v: number;
	base?: BlockCommonSerializedData;
};
export type ParseContext = {
	v: number;
	base: CommonSerializedData;
};
export type NoteMeta = {
	v: number;
};
// export type NoteStruct = Record<number,NoteStruct2>;
// export type NoteStruct2 = Record<number,NoteStruct>;

export type NoteData = {
	blocks: Record<number, CommonSerializedData>;
	order: number[]; // the order of bid's for note.lines
	// parts:Record<number,BlockCommonSerializedData>;
	// tree:any;
	// struct:Record<number,
};

export type SerializedNote = {
	meta: NoteMeta;
	data: NoteData;
};

export const cursor = shallowReactive(new Cursor2());
// export let note = new Note();
// export let note2 = new Note();
// cursor.note = note2;
// note2.lines.push(createBlankTextBlock(note2, "Hello there!!!"));
// cursor.note = note;

// export function replaceNote(n:Note){
// 	cursor.attachToNote(n);
// 	note = n;
// }

// @ts-ignore
window.CUR = cursor;

export async function setupDemo(note:Note,autoFocus=true){
	await note.clear(false);
	
	let firstLine = new B_Text(note, true);
	// if(autoFocus) wait(5).then(() => {
	// 	firstLine.focusStart();
	// });
	note.addChild(firstLine);
	note.addChild(new B_Text(note, true));
	// note.addChild(createBlankTextBlock(note,"How are you?"));
	// note.addChild(createBlankTextBlock(note,"How are you?"));
	// note.addChild(createBlankTextBlock(note,"How are you?"));
	// note.addChild(createBlankTextBlock(note,"How are you?"));
	// note.lines.push(new B_Text(undefined));
	// note.lines.push(new B_Text(undefined));

	let toggle = new B_Toggle(note);
	note.addChild(toggle);
	toggle.addChild(
		createBlankTextBlock(toggle,"This is a nested toggle!"),
		createBlankTextBlock(toggle,"This is another line."),
		createBlankTextBlock(toggle,"Another! ").with(b=>{
			b.addChild(new TB_Icon2(b,"https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-2/latest/files/assets/1f602.webp"));
			// let t = new B_Table(b,2,2);
			// t.setupRowsCols(true);
			// b.addChild(t);
		})
	);

	let t = new B_Table(note,3,2);
	t.setupRowsCols(true);
	note.addChild(t);

	note.addChild(new B_Text(note, true).with(b => {
		b.indentBy(1);
	}));
	note.addChild(new B_Text(note, true).with(b => {
		b.indentBy(2);
	}));
	note.addChild(new B_Text(note, true).with(b => {
		b.indentBy(2);
	}));
	note.addChild(new B_Text(note, true).with(b => {
		b.indentBy(3);
	}));
	note.addChild(new B_Text(note, true).with(b => {
		b.indentBy(2);
	}));

	////////
	// // first list
	// let testList = new B_List(note, "unordered");
	// testList.addChild(new B_Text(testList,true));
	// note.addChild(testList);

	// // // nested ordered list
	// let testList2 = new B_List(testList, "ordered");
	// testList2.addChild(new B_Text(testList2,true));
	// testList2.addChild(new B_Text(testList2,true));
	// testList.addChild(testList2); // could also use unshift here

	// // double nested list
	// let testList3 = new B_List(note, "unordered");
	// note.addChild(testList3);

	// let testList4 = new B_List(testList3, "unordered");
	// testList4.addChild(new B_Text(testList4,true));
	// testList3.addChild(testList4);
	// ////////

	// image
	let testImage = new B_Image(note);
	testImage.initCaption();
	function setupTestImage(t: B_Image) {
		// let c = t.initCaption();
		let c = testImage.getFirstChild() ?? t.initCaption();
		if(c) c.addChild(
			new TB_Text(c, "This is an example caption for a "),
			new TB_Text(c, "cool").with(v => {
				v.format.bold = true;
				v.format.italic = true;
				v.format.color = "#ffa500";
			}),
			new TB_Text(c, " image!"),
			new TB_Text(c, " with any "),
			new TB_Text(c, "rich text").with(v => {
				v.format.underline = true;
				v.format.wavyUnderlineTest = true;
			}),
			new TB_Text(c, " here 😁"),
		);
	}
	setupTestImage(testImage);
	note.addChild(testImage);

	// let testImage2 = new B_Image(testList2);
	// testList2.list.push(testImage2);

	// table test
	// let testTable = new B_Table(note, 8, 4);
	// note.lines.push(testTable);

	// last line
	note.addChild(new B_Text(note, true));

	// add lots of lines test
	const lorem200 = "Lorem ipsum, dolor sit amet consectetur adipisicing elit. Reiciendis eaque iusto, facere adipisci necessitatibus deleniti. Praesentium magnam velit ipsum neque omnis, et debitis repellendus id voluptate sint fugiat expedita excepturi, quasi quibusdam ullam ratione necessitatibus saepe quod vitae sequi molestias. In eaque quas ea quasi quaerat qui sit commodi suscipit, impedit explicabo deleniti vero maiores deserunt quia a error laborum dicta accusantium enim porro dignissimos pariatur distinctio officiis. Repellendus id odit beatae quod atque ad culpa distinctio eius nemo dolores voluptatum corrupti a earum, cupiditate assumenda rem, facilis aspernatur ullam quae maxime, quo sed sequi aperiam nihil! Ex harum suscipit quisquam. Beatae magnam laudantium accusamus recusandae asperiores quos cupiditate fugiat totam assumenda non, in optio vel sequi illo provident aut quis ipsam quia illum ad quod numquam animi debitis? Perferendis repellat rem, earum eligendi tenetur alias neque placeat sit facilis eos mollitia, totam dolor commodi harum quos omnis nihil modi corrupti soluta illo! Alias enim omnis cum velit saepe nisi ullam. Atque animi consectetur ipsam dolor, a ipsum nihil eveniet doloribus est, cum ea esse, distinctio fugit voluptatem quae magnam! Nesciunt tempora voluptates, qui molestias magnam unde aliquam officia enim veritatis, architecto doloremque ratione cum, itaque fugiat ipsam corporis iste?";
	function genLines(n=200){
		for (let i = 0; i < n; i++) {
			let start = Math.ceil(Math.random() * lorem200.length / 2);
			let len = Math.floor(Math.random() * lorem200.length / 3);
			let text = lorem200.substring(start, start + len - 1);
			note.addChild(createBlankTextBlock(note, text));
		}
	}
	genLines();
	(window as any).genLines = genLines;

	let line0 = note.getChildAt(0) as B_Text;
	let line1 = note.getChildAt(1) as B_Text;

	let testIcon = new TB_Icon2(line0);
	line0.addChildAtIndex(1, testIcon);

	// line0.addChild(new TB_Icon2(line0,"https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-3/latest/files/assets/1f970.webp"));
	line0.addChild(new TB_Icon2(line0,"https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-3/latest/files/assets/1f914.webp"));

	// line1.addChild(new TB_Text(line1, `Lorem ipsum dolor sit, amet consectetur adipisicing elit. Numquam ratione aperiam tenetur dicta recusandae? Earum magnam quod omnis rerum perspiciatis? Animi eligendi iste nulla et, nobis ullam cumque magnam debitis eius sed? A nemo ullam aliquam temporibus quibusdam fugiat assumenda aut quis eaque commodi voluptatibus pariatur at eligendi aliquid consectetur distinctio cumque, inventore dolorem ea ipsa saepe blanditiis quod laborum! Quia quae animi amet vero commodi dolore placeat nemo! Optio corrupti temporibus dicta, architecto repellat molestiae maxime dolorem enim veniam harum ut accusamus qui non facere illo quia omnis porro perspiciatis minima odit, illum quaerat quos sint? Sint, fuga perspiciatis repellendus voluptate, cumque eum earum illum sit alias recusandae tempora animi consequuntur aliquid. Nam nulla consectetur et qui ut itaque recusandae dolorem nostrum. Dolores consequuntur ab quas aut at earum non, enim laudantium repellat dignissimos, asperiores voluptatum fugiat doloribus reprehenderit cumque laboriosam! Error, laboriosam repellendus earum dolores quisquam a aspernatur debitis velit vero inventore! Explicabo quam incidunt deserunt iure quos, magnam quae reprehenderit, enim voluptates, nihil unde nisi asperiores itaque! Dignissimos repudiandae, ex optio doloribus dolorum, pariatur voluptatum quas magni dolor sequi voluptatem architecto tempore et! Expedita quaerat labore, explicabo eos possimus eveniet asperiores libero veniam unde, nemo praesentium! Perferendis ab commodi blanditiis, totam inventore fugit excepturi illum accusamus ratione veniam delectus dolorum? Officiis repudiandae fugiat, in est a fuga quam repellendus accusantium, eius perferendis cupiditate quibusdam dolores similique modi voluptas corrupti, suscipit ipsum corporis sit illo porro aliquid totam. Hic atque laborum harum, dolor debitis ex cum ipsa aliquid, similique ad iste maiores officiis illo odio error molestias vitae aut doloremque vel incidunt natus cupiditate inventore ab. Ducimus at sunt animi. Aliquid voluptatem fugiat cupiditate molestiae nisi expedita earum asperiores. Porro sint qui modi harum nemo quasi illum iste, maiores maxime sapiente aut quaerat, consectetur officia repellendus laboriosam veritatis? Eveniet accusantium nam autem, excepturi exercitationem velit. Minima sunt consequatur amet quidem magni earum! Est blanditiis animi nobis sint rem ratione maiores obcaecati quas, sit voluptates architecto harum commodi cum non consequuntur placeat nam consectetur, ipsam explicabo voluptatum aut facere, ipsum doloremque aperiam. Aspernatur dignissimos recusandae non, quibusdam ullam magnam. Mollitia adipisci labore modi corporis consectetur! Perferendis commodi doloribus voluptatem, laborum temporibus, ab earum sed voluptate modi nulla aut rerum tempore, minima incidunt ullam! Voluptates ullam magni exercitationem, rem dignissimos officiis earum provident illo voluptate amet, accusamus saepe, dolores minima. Nobis, molestias. Itaque eos corrupti distinctio nemo aliquid alias, esse minus, beatae perferendis corporis tempora perspiciatis impedit sunt. Maxime, voluptas cumque repellendus consequuntur id veniam recusandae impedit. Deleniti aspernatur veritatis, eos sequi repudiandae temporibus expedita omnis numquam at, sit velit corporis explicabo architecto porro aperiam adipisci libero eaque sunt quisquam eveniet laudantium natus autem tenetur? Quaerat omnis quod, earum eos eum aspernatur nemo quas molestias ipsum, nam eaque dolores consequuntur laboriosam necessitatibus praesentium, alias asperiores quasi eius. At optio debitis reprehenderit, eveniet sequi sint incidunt ea odit ut, illum doloremque hic ad ducimus quos nemo autem. Veniam modi soluta natus possimus dolorem eveniet, eos sit blanditiis accusantium ducimus rem porro.`));
	line1.addChild(new TB_Text(line1, lorem200));



	let h1 = new B_Header(note,2);
	h1.addChild(new TB_Text(h1,"YouTube Test"));
	note.addChildBeforeIndex(0,h1);
	note.addChildBeforeIndex(1,createBlankTextBlock(note,`https://www.youtube.com/watch?v=srZdDAJbHfc&`));
	let presLinkBlock = new B_Text(note);
	let presLink = new TB_Link(presLinkBlock,`https://docs.google.com/presentation/d/1p3KmC00g1e0q3ql4J7lvz2XJz2aaPVh0S5ou9qBRmQE/edit?usp=sharing`);
	let presLinkBlock2 = new B_Text(note);
	let presLink2 = new TB_Link(presLinkBlock2,`https://docs.google.com/presentation/d/1rOFXGiNqs6SBg-JXABcSJwkgY-buYzvkkRhWixLHAhA/edit?usp=sharing`);
	presLinkBlock.addChild(presLink);
	presLinkBlock2.addChild(presLink2);
	note.addChildBeforeIndex(2,presLinkBlock);
	note.addChildBeforeIndex(3,presLinkBlock2);
	note.addChildBeforeIndex(4,createBlankTextBlock(note));
	note.addChildBeforeIndex(5,createBlankTextBlock(note));
	// if(note.getChildAt(2)) cursor.selectBlock(note.getChildAt(2));
	// cursor.makeLink();
	// cursor.clearSel();

	let h2 = new B_Header(note,2);
	h2.addChild(new TB_Text(h2,"Other Tests"));
	note.addChildBeforeIndex(5,h2);
	
	
	if(autoFocus) setTimeout(() => {
		// note.cursor.moveTo(0,0,undefined,0);
		// for(const block of note.lines){
		// 	block.genLines();
		// }
		cursor.note?.focusInp2();
		note.hist.savePreStates();
		note.postInit();
		cursor.attachToNote(note);
	}, 10);
}
// setupDemo(note);

class SelReg {
	constructor() {

	}

	parts = reactive(new Set<B_TextPart>());
	// inps = new Set<HTMLInputElement>();

	clearSel() {
		console.log("cleared sel");
		for (const part of this.parts) {
			// part.inp?.remove();
			// if(part.inp) this.inps.delete(part.inp);
			// part.inp = undefined;
		}
		this.parts.clear();
	}
	selectOne(p: B_TextPart) {
		this.clearSel();
		this.parts.add(p);
		// p.inp = document.createElement("input");
		// p.inp.className = "part-inp";
		// this.inps.add(p.inp);

		// console.log(this.inps);
	}

	selectOne2(p: B_TextPart) {

	}
}
export const selReg = new SelReg();

export function traverseElementNext(start: HTMLElement, selector: string) {
	// Find the specific element
	// const specificElement = document.querySelector('.specific-element');

	// Traverse to the next sibling(s) and find the target element
	let targetElement = null;
	let sibling = start.nextElementSibling;

	while (sibling) {
		if (sibling.matches(selector)) {
			targetElement = sibling;
			break;
		}
		sibling = sibling.nextElementSibling;
	}

	console.log(targetElement);
}

function preventInInp(e: Event) {
	e.preventDefault();
}

export let ctrlKey = false;
export let shiftKey = false;
export let altKey = false;
export let moveByWordKey = false;
function updateModifiers(e: KeyboardEvent) {
	if(isMacOS()){
		ctrlKey = e.metaKey;
		shiftKey = e.shiftKey;
		altKey = e.altKey;
		moveByWordKey = e.altKey;
	}
	else{
		ctrlKey = e.ctrlKey;
		shiftKey = e.shiftKey;
		altKey = e.altKey;
		moveByWordKey = e.ctrlKey;
	}
}

export let mouseDown = [false, false, false];
export let dragging = false;
let startDraggingTime = -999;
export function startDragging(e: MouseEvent) {
	if (dragging) return;
	if (e.button != 0) return;
	// console.log(":: start dragging");
	dragging = true;
	startDraggingTime = performance.now();
	// note.cursor.startSel();
}
export function endDragging() {
	// console.log(":: end dragging");
	dragging = false;
	// note.cursor.endSel();
	// note.cursor.enableCursorAnim();
}
export function onDragging(e: MouseEvent) {
	// note.cursor.moveToCursor(e);
	if ((performance.now() - startDraggingTime) > 500) {
		// if(note.cursor._disableCursorAnim == 0) note.cursor.disableCursorAnim();
	}
	// DEBUG
	// if(note.cursor.hasSel()){
	// 	let c = note.cursor;
	// 	console.log(c.selStart?.node,c.selEnd?.node);
	// }
}

export const mouseCoords = {
	x: 0,
	y: 0,
	sx: 0,
	sy: 0,
	dist: 0,
};

document.addEventListener("mousedown", e => {
	mouseDown[e.button] = true;
	mouseCoords.sx = e.clientX;
	mouseCoords.sy = e.clientY;
	mouseCoords.x = e.clientX;
	mouseCoords.y = e.clientY;
	mouseCoords.dist = 0;
});
document.addEventListener("mouseup", e => {
	mouseDown[e.button] = false;
	if (dragging) {
		endDragging();
	}
	mouseCoords.sx = e.clientX;
	mouseCoords.sy = e.clientY;
	mouseCoords.x = e.clientX;
	mouseCoords.y = e.clientY;
	mouseCoords.dist = 0;
});
document.addEventListener("mousemove", e => {
	if(performance.now() < 500) return;
	const gs = useGlobalStore();
	gs.mx = e.clientX;
	gs.my = e.clientY; // <-- not sure if this is the ideal place for this but hopefully works alright!
	setGMXMY(gs.mx,gs.my);
	
	if (dragging) {
		onDragging(e);
	}

	if (mouseDown.includes(true)) {
		mouseCoords.x = e.clientX;
		mouseCoords.y = e.clientY;
		let dx = mouseCoords.x - mouseCoords.sx;
		let dy = mouseCoords.y - mouseCoords.sy;
		mouseCoords.dist = Math.sqrt(dx ** 2 + dy ** 2);
	}
});

async function updateWithinNote() {
	let s = getSelection();
	if (!s) return;
	if (s.rangeCount == 0) return;
	let r = s.getRangeAt(0);
	console.log(r);
	if (!r?.collapsed) return;

	// vvv - this fixes issue with clicking needing to refocus
	// setTimeout(()=>{
	// console.log("re focus");
	// this.note?.focusInp2(); // <-- NEW NOT SURE IF THIS IS OK HERE
	// note.focusInp2();
	// },0);

	await wait(0);
	cursor.moveToCursor();
}

document.addEventListener("keydown", async e => {
	updateModifiers(e);
	let k = e.key.toLowerCase();

	// other prevent things even when not focused in editor
	if(!["INPUT","TEXTAREA"].includes(document.activeElement?.tagName??"")) if(ctrlKey){
		if(k == "a") e.preventDefault(); // <-- always prevent ctrl+a
	}

	// global nav keybinds outside of note
	
	if(k == "w" && !ctrlKey && altKey && !shiftKey){
		e.preventDefault();
		const fs = useFileStore();
		let f = fs.activeFile;
		if(!f) return;
		if(!f.saved && !confirm("This filed has unsaved changes, close without saving?")){
			return;
		}

		fs.closeFile(f);
		return;
	}
	if((k == "pageup" || k == "pagedown") && !ctrlKey && altKey && !shiftKey){
		e.preventDefault();
		let dir = (k == "pageup" ? -1 : 1);
		const fs = useFileStore();
		let f = fs.activeFile;
		if(!f) return;

		let ind = fs.openedFiles.indexOf(f);
		let newInd = ind + dir;
		if(newInd < 0) newInd = fs.openedFiles.length-1;
		else if(newInd >= fs.openedFiles.length) newInd = 0;
		
		let newFile = fs.openedFiles[newInd];
		if(newFile) fs.openFile(newFile);
	}

	// 

	if (document.activeElement != cursor.note?.mainInp) {
		return; // new: fixed so you can type in other regular text boxes in the editor without it refocusing back into the note
	}

	// updateWithinNote();

	// if(k == "shift") note.cursor.startSel();

	// 

	if(k == "k" && ctrlKey && !altKey && !shiftKey){ // <-- add link
		let p = cursor.part;
		let b = p?.getBlock();
		if(p && b){
			e.preventDefault();
			// cursor.startHA("add-custom");
			// let link = new TB_Link(b,"https://google.com");
			// p.addAfterThis(link);
			cursor.makeLink();
		}
	}

	if(k == "k" && ctrlKey && shiftKey){ // delete block
		e.preventDefault();
		
		cursor.dontRefillEmpties = true;
		if(altKey){
			// await cursor.moveByVertical(1);
			cursor.part?.getRootBlock().removeSelf();
		}
		else{
			// await cursor.moveByVertical(1);
			cursor.part?.getBlock()?.removeSelf();
		}
		cursor.dontRefillEmpties = false;
		
		return;
	}

	if(k == "z" && ctrlKey && !altKey){
		if(shiftKey){
			cursor.note?.hist.redo();
		}
		else{
			cursor.note?.hist.undo();
		}
	}
	
	if(k == "b" && altKey){
		e.preventDefault();
		let p = cursor.part as TB_Text;
		if(p){
			p.format.bold = !p.format.bold;
			p.format.underline = !p.format.underline;
			cursor.note?.applyAction("toggle some formatting");
		}
		return;
	}

	if(k == "c" && ctrlKey && !shiftKey){
		e.preventDefault();
		cursor.copy();
	}
	if(k == "x" && ctrlKey && !shiftKey){
		e.preventDefault();
		cursor.copy();
		await cursor.backspaceSel();
	}

	if (k == "escape") {
		const gs = useGlobalStore();
		if(gs.dropdowns.size) return;
		else if(gs.menus.size) return;
		else selReg.clearSel();
	}

	if (k == "tab") {
		e.preventDefault();
		if(!cursor.part) return;

		let b = cursor.part.getBlock();
		if(b && b.indent != 0){
			cursor.startHA("indent-by");
			if(shiftKey){
				b.indentBy(-1);
			}
			else{
				b.indentBy(1);
			}
			// setTimeout(() => {
			// 	cursor.moveToCursor();
			// },0);
		}
		else if(!shiftKey){ // <-- it feels weird to type a regular tab character with shift+tab
			// regular tab key insert
			await cursor.add("\t");
			// setTimeout(() => {
			// 	cursor.moveToCursor();
			// }, 0)
		}
	}

	// break out up
	if (k == "enter" && ctrlKey && shiftKey && altKey) {
		// cursor.makeLineAbove();
		cursor.startHA("line-above");
		cursor.makeGlobalLineAbove();
		cursor.note?.applyAction("global line above");
		return;
	}
	// break out down
	if (k == "enter" && ctrlKey && !shiftKey && altKey) {
		// cursor.makeLineBelow();
		cursor.startHA("line-below");
		cursor.makeGlobalLineBelow();
		cursor.note?.applyAction("global line below");
		return;
	}
	// new line up
	if (k == "enter" && ctrlKey && shiftKey && !altKey) {
		cursor.startHA("line-above");
		cursor.makeLineAbove()
		cursor.note?.applyAction("line above");
		return;
	}
	// new line down
	if (k == "enter" && ctrlKey && !shiftKey && !altKey) {
		cursor.startHA("line-below");
		cursor.makeLineBelow();
		cursor.note?.applyAction("line below");
		return;
	}

	// add shift+enter line
	if (k == "enter" && shiftKey) {
		e.preventDefault();
		// cursor.add("\n");

		let p = cursor.part;
		if (!p) return;
		if (!p.parent) return;
		if (!(p instanceof B_TextPart)) return;

		cursor.startHA("shift-enter");

		// p.addAfter();
		let r = p.getPos(0);
		console.log("y: ", r?.y);

		// p.parent.addAfter(p,new TB_Text(p.parent,"\n"+zws));
		dontRemoveZWS = true;
		await cursor.add("\n" + zws,false,1);
		dontRemoveZWS = false;

		return;
	}

	// regular enter
	if (k == "enter" && !ctrlKey && !shiftKey && !altKey) {
		e.preventDefault();

		cursor.startHA("enter");
		cursor.regularEnter();
	}

	if (k == "a" && ctrlKey) {
		e.preventDefault();
		cursor.selectAll();
	}

	if (k == "b" && altKey) {
		e.preventDefault();
		// cursor.part?.parent?.breakupParts(); // V6
	}

	if (k == "t" && altKey) {
		e.preventDefault();

		// console.log(cursor.part?.getNext())cursor.startHA("add-icon");;
		console.log((cursor.findNextPart(1, undefined, cursor.part as B_TextPart) as B_TextPart)?.getSpan?.());

		return;
	}

	if (k == "," && altKey) {
		e.preventDefault();
		if (!cursor.note) return;
		let line = cursor.note.lines[0] as B_Text;
		let newPart = new TB_Text(line, "part 1...");
		line.addChild(newPart);
	}

	if (k == "q" && altKey) {
		e.preventDefault();
		console.log(cursor.part?.getPath());
	}

	if (k == "d" && altKey) {
		e.preventDefault();
		cursor.applyTextFormatting(w => {
			// w.format.color = "#ffa500";
			w.format.color = "#e07000";
		});
	}
	if (k == "e" && altKey) {
		e.preventDefault();
		let { edits } = cursor.getEditRegions() ?? {};
		console.log("EDIT REGIONS", edits);
		return;
	}
	if (k == "gg" && altKey) {
		e.preventDefault();
		let list: B_TextPart[] = [];
		cursor.applyTextFormatting(w => {
			list.push(w);
		});
		let first = list[0].getPrevious();
		let last = list[list.length - 1].getNext();
		let last2 = list[list.length - 1].getPrevious();
		for (const w of list) {
			// w.removeSelf();
			w.setText("");
		}
		if (last) if (last instanceof B_TextPart) {
			last.focus();
			last2 = undefined;
		}
		if (last2) if (last2 instanceof B_TextPart) last2.focus(last2.len);
		return;
	}
	if (k == "g2" && altKey) {
		e.preventDefault();
		// cursor.backspaceSel();
		// (cursor.part?.getBlock() as B_Text).parts.push(new TB_Icon(cursor.part?.getBlock()));
		let block = cursor.part?.getBlock();
		if (!(block instanceof B_Text)) return;

		let p = (cursor.part as B_TextPart).splitSelfAt(cursor.si);
		if (!p) p = cursor.part as B_TextPart;
		p.addBeforeThis(new TB_Text(block, zws));
		p.addBeforeThis(new TB_Icon(block));
		// p.addBeforeThis(new TB_Text(block,zws));
		p.focus();

		return;
	}
	if (k == "g" && altKey) {
		e.preventDefault();
		addAnimatedEmoji(shiftKey);

		return;
	}

	if (k == "c" && altKey) {
		e.preventDefault();
		cursor.coalesceEditRegions(undefined, {
			fromSel: true,
			expand: true
		});
		cursor.note?.applyAction("coalesce");
	}

	if (k == "f" && altKey) {
		e.preventDefault();
		let def = TB_Text.prototype.getDefaultFormat();
		cursor.applyTextFormatting(p => {
			// p.format.color = "#fff";
			// p.format.bold = false;
			// p.format.italic = false;
			// p.format.underline = false;
			// p.format.highlight = false;
			for(const kp in def){
				let k = kp as keyof typeof TB_Text.FORMAT;
				p.format[k] = def[k] as never;
			}
		});
		return;
		// let start = cursor.part;
		// let next = cursor.findNextPart(1, v => {
		// 	if (v == start) {
		// 		console.warn("was the same as start...");
		// 		return false;
		// 	}
		// 	return true;
		// });
		// console.log("NEXT:", toRaw(next));
	}

	if (k == "q" && altKey && ctrlKey) { // log info
		e.preventDefault();

		let p = cursor.part;
		if (!(p instanceof B_TextPart)) return;

		console.log({
			index: p.parent?.getChildIndex(p),
			pid: p.pid,
			text: p.text.substring(0, 30),
			span: p.span,
			next: toRaw(p.getNext()),
			prev: toRaw(p.getPrevious()),
			siblings: toRaw((p.parent as B_Text)?.getChildren()),
			part: toRaw(p),
		});
	}

	// control keys

	if (ctrlKey) {
		if (k == "u" && !altKey && !shiftKey) {
			e.preventDefault();
			// cursor.applyTextFormatting(p => {
			// 	p.format.underline = true;
			// });
			cursor.applyTextFormatting2(["underline"]);
		}
		if (k == "b" && !altKey && !shiftKey) {
			e.preventDefault();
			// cursor.applyTextFormatting((p,f) => {
			// 	p.format.bold = !f.format.bold;
			// });
			cursor.applyTextFormatting2(["bold"]);
		}
		if (k == "i" && !altKey && !shiftKey) {
			e.preventDefault();
			// cursor.applyTextFormatting(p => {
			// 	p.format.italic = true;
			// });
			cursor.applyTextFormatting2(["italic"]);
		}
		if (k == "h" && shiftKey && !altKey){
			e.preventDefault();
			// cursor.applyTextFormatting(p => {
			// 	p.format.highlight = true;
			// });
			cursor.applyTextFormatting2(["highlight"]);
		}
		if(k == "s" && altKey && !shiftKey){
			e.preventDefault();
			// cursor.applyTextFormatting(p=>{
			// 	p.format.strikethrough = true;
			// });
			cursor.applyTextFormatting2(["strikethrough"]);
		}
	}

	if((k == "arrowup" || k == "arrowdown") && altKey && !shiftKey && !ctrlKey && cursor.note){
		preventInInp(e);
		let dir = (k == "arrowup" ? -1 : 1);
		cursor.startHA("move-block-vertically");
		cursor.note.hist.dontStartAction = true;
		let list = cursor.getBlocksInSelection();
		if(!list) return;
		if(dir > 0) list.reverse();
		for(const b of list){
			// cursor.part?.getBlock()?.moveVertically(-1);
			let res = await b.moveVertically(dir,true);
			if(!res) break;
		}
		cursor.note.hist.dontStartAction = false;
		await wait(0);
		cursor.moveToCursor();
		cursor.flagUpdateSel();
		return;
	}
	if(k == "arrowright" && altKey && !ctrlKey && !shiftKey && cursor.note){ // move into...
		preventInInp(e);
		cursor.startHA("move-block-vertically");
		cursor.note.hist.dontStartAction = true;
		let list = cursor.getBlocksInSelection();
		if(!list) return;
		for(const b of list){
			let last = b.getPrevious();
			if(!last?.canAddChild(b)) break;
			b.moveTo(last);
		}
		cursor.note.hist.dontStartAction = false;
		await wait(0);
		cursor.moveToCursor();
		cursor.flagUpdateSel();
		return;
	}
	if(k == "arrowleft" && altKey && !ctrlKey && !shiftKey && cursor.note){ // move out of...
		preventInInp(e);
		cursor.startHA("move-block-vertically");
		cursor.note.hist.dontStartAction = true;
		let list = cursor.getBlocksInSelection();
		if(!list) return;
		list.reverse();
		for(const b of list){
			let last = b.parent;
			if(!last?.parent?.canAddChild(b)) break;
			let ind = last.getIndex();
			if(ind == undefined) break;
			b.moveTo(last.parent,ind+1);
		}
		cursor.note.hist.dontStartAction = false;
		await wait(0);
		cursor.moveToCursor();
		cursor.flagUpdateSel();
		return;
	}

	// standard movement

	if (k == "arrowright" || (altKey && k == "l")) {
		preventInInp(e);
		// note.cursor.moveRight();
		// if (e.ctrlKey) cursor.moveBy(1, true, true, e.shiftKey);
		if (moveByWordKey) await cursor.moveByWord(1,shiftKey);
		else cursor.moveBy(1,undefined,undefined,shiftKey);
	}
	else if (k == "arrowleft" || (altKey && k == "j")) {
		preventInInp(e);
		// note.cursor.moveLeft();
		if (moveByWordKey) await cursor.moveByWord(-1,shiftKey);
		else cursor.moveBy(-1,undefined,undefined,shiftKey);
	}
	else if (k == "arrowdown" || (altKey && k == "k")) {
		preventInInp(e);
		// note.cursor.moveDown();
		let startPart = cursor.part;
		let startSi = cursor.si;
		await cursor.moveByVertical(1,shiftKey);
		let curBlock = cursor.part?.getBlock();
		if(cursor.part == startPart && cursor.si == startSi && (curBlock ? (curBlock.parent instanceof Note && curBlock.getIndex() == curBlock.parent.getChildrenLength()-1) : false)){
			// we didn't move at all... try to make new line below...
			await cursor.makeGlobalLineBelow();
		}
	}
	else if (k == "arrowup" || (altKey && k == "i")) {
		preventInInp(e);
		// note.cursor.moveUp();
		cursor.moveByVertical(-1,shiftKey);
	}

	if (k == "home" || (altKey && k == "u")) {
		preventInInp(e);
		// note.cursor.cursorHome();
		if(ctrlKey) cursor.moveToStart(shiftKey);
		else cursor.home(shiftKey);
		return;
	}
	if (k == "end" || (altKey && k == "o")) {
		preventInInp(e);
		// note.cursor.cursorEnd();
		if(ctrlKey) cursor.moveToEnd(shiftKey);
		else cursor.end(shiftKey);
		return;
	}

	if (k == "backspace") {
		// note.cursor.cursorBackspace(ctrlKey);

		if (cursor.part) {
			if(moveByWordKey && !cursor.tmpSel.enabled && cursor.isStartOfBlock() && cursor.part.getBlock() && cursor.part.getBlock()?.indent != 0){
				cursor.startHA("de-indent");
				let b = cursor.part.getBlock();
				b?.indentBy(-b.indent); // basically clear the indent
			}
			else if(moveByWordKey){
				cursor.startHA("backspace-word");
				await cursor.moveByWord(-1,false,1);
			}
			else{
				const startOfBlock = cursor.isStartOfBlock();

				if(startOfBlock && !cursor.context.get("backspaceLineStart")){
					console.warn("another block is preventing backspaceLineStart",cursor.context.getVal("backspaceLineStart").by);
					return;
				}
				
				// cursor.startHA(cursor.isStartOfBlock() ? "backspace-line-start" : "backspace");
				cursor.startHA(startOfBlock ? "backspace-line-start" : "backspace"); // <-- we want backspacing to delete a line or shift text up to be it's own non merged event
				let curPart = cursor.part;
				let next = curPart.getNext() as B_TextPart;
				cursor.part.backspace(cursor.si);
				if (cursor.part != curPart) {
					console.warn("!!! PART CHANGED !!!", cursor.part, cursor.si, curPart);
					// await wait(0);
					// if(next) cursor.gotoPart(next,0); // fixes pressing backspace to delete first part of a line
					// ^^^ - NOTE: this is disabled currently to fix bug where pressing enter in a line to split it and move it down, then going back up to rejoin, then pressing shift+enter and then going back up to rejoin causes the cursor to detect a change and move to the next part -- i haven't seen the above issue with this disable so hopefully it's okay

					//////
					// cursor.part.onBackspaceInto(curPart); // <-- this was the original
					// cursor.part.parent?.onBackspaceInto(curPart);
				}
			}
		}
	}
	if (k == "delete") {
		// note.cursor.cursorDelete(ctrlKey);

		if (cursor.part) {
			// let curPart = cursor.part;
			// cursor.moveBy(1,false,true);
			if(moveByWordKey){
				cursor.startHA("delete-word");
				await cursor.moveByWord(1,false,2);
			}
			else{
				cursor.startHA("delete");
				let res = cursor.validateMoveBy(1);
				if (res || (!res && cursor.isStartOfSubLine())) cursor.part.backspace(cursor.si, true); // only move if we actually moved right by one -- added the subline check for making it work at the end of sub lines
			}
			// cursor.part.backspace(cursor.si+1,true);
		}
	}

	if (k == "q") {
		// console.log(note.cursor.getCurElm());
	}
	if (k == "w") {
		// note.cursor.moveTo(0,0,note.cursor.getCurElm());
		// note.cursor.updatePos();
	}
	if (k == "v") {
		if (document.activeElement?.tagName == "INPUT") return;
		// note.cursor.add("v");
	}
});
document.addEventListener("keyup", e => {
	updateModifiers(e);

	let k = e.key.toLowerCase();
	// if(k == "shift") note.cursor.endSel();

	cursor.note?.focusInp();
});

export type SelRect = {
	x: number;
	y: number;
	w: number;
	h: number;
	start: boolean;
	end: boolean;
	// we can add more properties at a later time if need to make it more fancy like vscode
};

export const measureCan = document.createElement("canvas");
export const measureCtx = measureCan.getContext("2d")!;
export function setMeasureText(elm: HTMLElement) {
	let comp = getComputedStyle(elm);
	measureCtx.font = `${comp.fontSize} ${comp.fontFamily}`;
	console.log("FONT", measureCtx.font);
	return {
		fontSize: comp.fontSize,
		fontFamily: comp.fontFamily
	};
}

export function getPos(node: Node | ChildNode | undefined, offset: number) {
	if (!cursor.note) return;
	if (!node) return;

	let r = document.createRange();
	// if(node.textContent){
	// 	if(offset >= node.textContent.length) offset = node.textContent.length-1;
	// }
	// else offset = 0; // <-- NEW: not sure if we should have this check here just in case

	let part = cursor.note.getPartByNode(node);
	if (part) {
		if (offset > part.len) offset = part.len; // new -- fixes some bugs where the caret gets lost and stuck
	}

	r.setStart(node, offset);
	r.setEnd(node, offset);
	return r.getBoundingClientRect();
}
export function getPartPos(part: B_TextPart, offset: number) {
	if (!cursor.note) return;

	let node = part.getNode();
	if (!node) return;

	let r = document.createRange();

	if (part) {
		if (offset > part.len) offset = part.len; // new -- fixes some bugs where the caret gets lost and stuck
	}

	r.setStart(node, offset);
	r.setEnd(node, offset);
	return r.getBoundingClientRect();
}

export function wait(delay: number) {
	// if(delay == 0) delay = 1;
	// delay *= 400;
	// if(delay > 1000) delay = 1000;
	return new Promise<void>(resolve => {
		setTimeout(() => {
			resolve();
		}, delay);
	});
}

// @ts-ignore
// window.note = note;
// @ts-ignore
// window.note2 = note2;
// @ts-ignore
window.cursor = cursor;

// 
// const blockReg = new Map<string,Block<any>>();

export type BlockConstructor = new (...args: any[]) => Block<any>;

export const blockReg = new Map<string, BlockConstructor>();
(window as any).blockReg = blockReg;

[
	B_Text,
	B_Image,
	B_Table,
	B_TableCell,
	B_Toggle,
	B_Header,
	B_Checklist,
	B_Li,
	B_List,
	B_Video,
	B_VideoItem,
	B_HR,

	TB_Text,
	TB_Icon2,
	TB_Link,
].forEach(v=>{
	blockReg.set(v.prototype.getId(),v);
});


(window as any).BT = B_Text;

// function update() {
// requestAnimationFrame(update);
// console.log("CNT:",note.cursor.updateSelCnt);
// note.cursor.updateSelCnt = 0;
// }

export async function init() {
	// 
	// let gs = useGlobalStore();
	// gs.openFiles.push(note);
	// gs.openFiles.push(note2);

	// auto clean on page load
	await FolderManager.cleanupInvalidFolders();

	// auto open most recently opened workspace

	const mostRecentRemoteWS = localStorage.getItem("mostRecentRemoteWS");
	console.log("::::::MOST RECENT (REMOTE)",mostRecentRemoteWS);
	if(mostRecentRemoteWS){
		await loginProm;
		try{
			let meta = JSON.parse(mostRecentRemoteWS);
			console.log("auto opening last workspace... (REMOTE)",meta);
			Workspace.autoLoadFirstFile = false;
			let w = await RemoteWorkspace.openByMeta(meta);
			Workspace.autoLoadFirstFile = true;
		}
		catch{
			console.warn("Failed to open recent remote workspace");
		}
	}
	else{
		const mostRecentFolder = await FolderManager.getMostRecentFolder();
		if (mostRecentFolder && await ensurePermission(mostRecentFolder.handle)) {
			console.log("auto opening last workspace...");
			Workspace.autoLoadFirstFile = false;
			let w = await LocalWorkspace.openFromHandle(mostRecentFolder.handle);
			Workspace.autoLoadFirstFile = true;

			if(w){
				// TEMP
				let note = cursor.note!;
				if(note && false){
					note.ws = w;
					note.hist.started = true; // ok now it's ready listen for some actions

					let file:OpenedFile<Note> = {
						data:note,
						name:"demo_file.umm",
						path:"",
						saved:false,
						ws:w!,
						contents:{
							data:new ArrayBuffer(0),
							name:"demo_file.umm",
							type:"file"
						}
					};
					note.file = file;
					useFileStore().openFile(file);
				}
			}
		}
	}

	// main update
	// update();
}

window.addEventListener("resize", e => {
	cursor.moveToCursor(); // <-- maybe to reposition the cursor correctly when resizing the page
	cursor.flagUpdateSel();
});

// // NOTES:

// // 3️⃣ Generic constructor type
// type ShapeConstructor<T extends Shape = Shape> = new (...args: any[]) => T;

// // 4️⃣ Registry type mapping IDs to constructors
// interface ShapeRegistry {
//     circle: typeof Circle;
//     rectangle: typeof Rectangle;
// }

// // 5️⃣ The actual registry object
// const shapeRegistry: ShapeRegistry = {
//     circle: Circle,
//     rectangle: Rectangle
// };

// // 6️⃣ Factory function with full type safety
// function createShape<K extends keyof ShapeRegistry>(
//     type: K,
//     ...args: ConstructorParameters<ShapeRegistry[K]>
// ): InstanceType<ShapeRegistry[K]> {
//     const ShapeClass = shapeRegistry[type];
//     return new ShapeClass(...args);
// }

(window as any).splitByDate = async ()=>{
	let n = cursor.note;
	if(!n) return;

	let p = cursor.getFirstPart() as B_TextPart|undefined;
	while(p){
		// let res = p.text.matchAll(/\d\d?\/\d\d?\/\d\d?/g);
		let res;
		let min = 0;
		do{
			let res = p.text.substring(min).match(/\D\d\d?\/\d\d?\/\d\d?/);
			// console.log(res);
			let i = res?.index;
			if(res && i != undefined){
				// i += min;
				console.log("go to",min,i);
				cursor.gotoPart(p,i+1);
				await wait(0);
				await cursor.regularEnter();
				// await wait(0);
				cursor.moveBy(res[0].length-1);
				// await wait(0);
				// console.log("split");
				// min = i+res[0].length;
				// await wait(1500);
			}
		}
		while(res);
		// for(const r of res){
		// 	// console.log(r);
		// 	let i = r.index;

		// }
		
		// 
		
		p = cursor.findNextPart(1,undefined,p) as B_TextPart;
	}
};

/**
 * To open non-text files or really, non-note files
 */
export async function openMediaFileFromPath(path:string){
	const gs = useGlobalStore();
	if(!gs.ws) return;

	let contents = await gs.ws.openFile(normalizePath(path));
	if(!contents){
		console.warn("contents not found");
		return;
	}

	let [folderPath,filename] = resolvePath(path);

	let newFile:OpenedFile<void> = {
		ws:gs.ws,
		path:path,
		data:undefined,
		name:filename,
		saved:true,
		contents:contents
	};

	const fs = useFileStore();
	fs.openFile(newFile);
	
	let td = new TextDecoder();

	let time = performance.now();

	// if(filename.endsWith(".json")){
	// 	console.log("using umm json parser");
	// 	try{
	// 		let data = JSON.parse(td.decode(contents.data));
	// 		await n.parseNote(data);
	// 		console.log(":: successfully parsed note",performance.now()-time);
	// 	}
	// 	catch(e){
	// 		console.warn("failed to parse note",e);
	// 	}
	// }
	// else{
	// 	let b = createBlankTextBlock(n,td.decode(contents.data) ?? zws);
	// 	n.lines.push(b);
	// 	await b.focusStart();
	// }
}
export async function openNoteFileFromPath(path:string,customWS?:Workspace){
	const gs = useGlobalStore();
	let ws = customWS ?? gs.ws;
	if(!ws) return;

	const fs = useFileStore();
	if(!customWS){
		let existing = fs.openedFiles.find(v=>v.path == path);
		if(existing){
			fs.openFile(existing);
			return;
		}
	}

	let contents = await ws.openFile(normalizePath(path));
	if(!contents){
		console.warn("contents not found");
		return;
	}

	let [folderPath,filename] = resolvePath(path);

	let oldNote = cursor.note;
	let oldPart = cursor.part;
	let oldSi = cursor.si;
	
	let n = new Note();
	// n.saved = true;
	if(n.file) setFileSaved(n.file,true);
	n.ws = ws;
	await n.clear();

	let newFile:OpenedFile<Note> = reactive({
		ws,
		path:path,
		data:n,
		name:filename,
		saved:true,
		contents:contents
	});

	if(!customWS) newFile = fs.openFile(newFile);
	n.file = newFile;
	
	if(!n) return;

	cursor.attachToNote(n);

	let td = new TextDecoder();

	let time = performance.now();

	if(filename.endsWith(".umm")){
		console.log("using umm package parser");
		try{
			let zip = await new JSZip().loadAsync(contents.data);
			let dataJson = await zip.file("data.json").async("string");
			
			let data = JSON.parse(dataJson);
			await n.parseNote(data);
			console.log(":: successfully parsed note",performance.now()-time);
		}
		catch(e){
			console.warn("failed to parse note",e);
		}
	}
	else if(filename.endsWith(".json")){
		console.log("using umm json parser");
		try{
			let data = JSON.parse(td.decode(contents.data));
			await n.parseNote(data);
			console.log(":: successfully parsed note",performance.now()-time);
		}
		catch(e){
			console.warn("failed to parse note",e);
		}
	}
	else{
		let b = createBlankTextBlock(n,td.decode(contents.data) ?? zws);
		n.lines.push(b);
		await b.focusStart();
	}

	if(oldNote){
		cursor.attachToNote(oldNote);
		if(oldPart) cursor.gotoPart(oldPart,oldSi);
	}

	return newFile;
}

export async function addFile(demo=false,name?:string,customWS?:Workspace){
	const gs = useGlobalStore();
	const fs = useFileStore();

	let ws = customWS ?? gs.ws;
	
    if(!ws){
        alert("You have to have a workspace open to add a new file");
        return;
    }

    if(name == undefined) name = `New File ${Note._noteId+1}`;
    
    let note = new Note();
    note.ws = ws;
    let file:OpenedFile<Note> = {
        data:note,
        contents:{
            data:new ArrayBuffer(0),
            name:name,
            type:"file"
        },
        name:name,
        path:"#"+name,
        saved:false,
        ws
    };
    note.file = file;
    if(!customWS) fs.openFile(file);
    await note.clear();

    if(demo){
        note.clearChildren(true);
        await setupDemo(note,true);
    }

    // hist stuff
    await note.hist.savePreStates();
	note.postInit();
    note.hist.started = true;

    note.focusFirstPart();

	return file;
}

export function addAnimatedEmoji(alt=false){
	let block = cursor.part?.getBlock();
	if (!(block instanceof B_Text)) return;

	cursor.startHA("add-icon");

	// let url = e.shiftKey ? "/gifs/emoji-ms-care.gif" : undefined;
	// let url = e.shiftKey ? "https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-3/latest/files/assets/1f970.webp" : undefined;
	let url = alt ? "https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-3/latest/files/assets/1f914.webp" : undefined;
	if(url == undefined) url = `https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-4/latest/files/assets/26f9-fe0f.webp`;
	if(ctrlKey){
		url = `https://registry.npmmirror.com/@lobehub/fluent-emoji-anim-1/latest/files/assets/1f44d.webp`;
	}

	if (cursor.si <= 0 || cursor.si == (cursor.part as B_TextPart).len) {
		let p = (cursor.part as B_TextPart);
		let p2 = new TB_Icon2(block,url);
		if (cursor.si == 0) {
			console.log(0);
			p.addBeforeThis(p2);
			p.focus(0);
		}
		else {
			console.log(1);
			p.addAfterThis(p2);
			p2.focus(p2.len);
		}
		cursor.note?.applyAction("add icon");
		return;
	}

	// console.log(2, "other");

	let p = (cursor.part as B_TextPart).splitSelfAt(cursor.si);
	if (!p) p = cursor.part as B_TextPart;
	// p.addBeforeThis(new TB_Icon2(block,"🎀"));
	// p.addBeforeThis(new TB_Icon2(block,"_"));
	p.addBeforeThis(new TB_Icon2(block,url));
	p.focus();

	cursor.note?.applyAction("add icon");
}


export type ButtonType = "normal" | "transparent" | "accent";
export type ButtonSize = "normal" | "large";
export type ExplorerSubPaneType = "all" | "folders";
export enum IndentType{
	none,
	bullet,
	number,
	checklist
}

window.addEventListener("beforeunload",e=>{
	const fs = useFileStore();
	if(fs.openedFiles.some(v=>!v.saved)){
		e.preventDefault();
		alert("unsaved");
	}
});

// 

export async function initScratchPadWorkspace(){
    const ws = await InMemoryWorkspace.open();
    if(!ws){
        console.warn("Failed to open in-memory workspace for scratch pad");
        return;
    }
    
    // const file = await addFile(true,"scratch_pad.umm",ws);
    const file = await addFile(false,"scratch_pad.umm",ws);
    if(file){
        file.name = "scratch_pad.umm";
        file.path = "scratch_pad.umm";
    }
    await saveFile(file);

    scratchPadWorkspaces.push(ws);

    // 

    const f = await ws.openFile("scratch_pad.umm");
    if(!f){
        console.error("err 1");
        return;
    }
    
    const f2 = await openNoteFileFromPath("scratch_pad.umm",ws);
    if(!f2){
        console.error("err 2");
        return;
    }

	// if(!openedScratchPadFiles.some(v=>v.ws.id != ws.id)) openedScratchPadFiles.push(f2);
	openedScratchPadFiles.push(f2);

	activeScratchPadFile.value = f2;

    // openedFiles.push(f2);
	return f2;
}