# 1/7/26 (Wednesday) -- Week 1
- this is a little behind now but here it is
- fixed bug where it required using the arrow keys at least one before you could start typing (NEED TO REMEMBER THIS ISN'T A BUG ITS JUST A LIMITATION OF THE SYSTEM AT THE MOMENT -- so not fixed yet)
    - but did come up with a way with mouse up that's maybe good enough right now (just doesn't work with double click to select)
- started server

# 1/8/26 (Thursday)
- added mostly working support for caret on blank line
    - seems to work in most cases but doesn't seem to work perfectly (double arrow key press) when there is a blank line both above and below

# 1/9/26 (Friday)
- span refs are no longer uninitialized -- they get incorrectly reset because of vue when parts are deleted
- added getChildren() and getChildrenLength() properties to blocks
- added removeSelf() and onChildWasRemoved() to blocks
    - default action is when child was removed and your new child length is 0 then remove yourself too
- added len getter on text parts so that if it's marked as empty it should return a length of 0, even though there is a zero width space inside
- redid some of the caret on blank line code and it works pretty good now!
- fixed up code for backspace into
- when pressing backspace on an empty line it deletes it and takes you up to the end of the line above
- when pressing enter it creates a blank line below and positions your caret there
- added isEmpty() method to parts

# 1/10/26 (Saturday)
- started trying to get shift+enter to work with caret
    - it works now but there's a double press for arrow keys
- fixed table cell to support a list of blocks inside
- fixed text parts to not flash when deleting to an empty string
- added option to disable the zws being removed
- added addAfterThis and addBeforeThis methods but i don't think they work quite right
- fixed shift+enter blank lines not working for the first blank line
- started trying to add "- " making a new unordered list
- fixed some cases where part.text and the final output wheren't the same
- added createBlankTextBlock() helper function
- fixed deleting all content in a table cell so that it always leaves a blank B_Text
- fixed shift+enter so it should basically be completely functional now 

# 1/11/26 (Sunday)
- fixed when backspacing out of a block into a blank shift+enter line and trying to delete would require a double press

# 1/12/26 (Monday) -- Week 2
- did some more work but idk what it was -- look at github diffs
- hey 1/12/26 was a special day!!

# 1/21/26 (Wednesday)
- split code part at offset works
- fixed bugs with text parts starting on new shift+enter lines
- probably some other small bug fixes
- tried getting deleting levels of list indents working but it's super buggy and complicated

# 1/22/26 (Thursday)
- added indent support with basic li to BlockBase to respect indent property on blocks
- temporarily disabled animations on cursor and selections
- tried some different ways for custom selections but they just cook my computer for some reason lol (compNewSel())
- added temporary onMove event to TestEditor.vue for this
- added indentBy method to blocks
- took out a bunch of debug statements
- fixed "getRightChain" to actually work within an infinite loop
- fixed backspacing at the beginning of a block to consume the backspace with de-indenting if it's not at indent 0
- finished pressing backspace at line (indent 0) so that all of the parts go at the end of the previous block
- added dragging and startPart/startSi properties for fake sel regions (still don't know if i want to try to make the real selection work or figure out a faster way to do fake selections)
- fix moveBy causing errors when no part is selected
- add autoCoalesce but in order for it to work good there needs to be a system where when a TextPart is deleted, it stores if the caret was in there, then stores that caret at some negative/overflow index to say it was outside of the one beside it or something, and keep shifting, to eventually correct it to somewhere real after it's done -- still not completely sure how to do this but this should hopefully be a one fix for all for these kinds of issues
- added makeLineAbove() and makeLineBelow() methods on Cursor2 from ctrl+enter and ctrl+shift+enter
    - they return the new line but it's not reactive so they are wrapped in reactive (need to remember this issue)
- added pressing enter at the start of lines, end of lines, at the start of parts in the middle of lines, and in the middle of parts in the middle of lines
    - it works almost entirely without issues except there are some small bugs when pressing enter at the start of shift+enter lines, like an extra move right or something i think

# 1/23/26 (Friday)
- fixed clicking on non text blocks/text parts would case them to disappear and take the caret somewhere it couldn't go
- fixed clicking other text on the site/testeditor from being able to move the caret there or modify anything
- changed starting an unordered list to simply need to start with "- " instead of that being the only thing inside, allowing you to indent existing text parts
- tried starting new select system
    - span select cont wrapper for TextPart.vue
    - selected:boolean prop on Block
    - selParts:[] on Cursor2
- added new mode to autoCoalesce but it's still not great
- fixed pressing regular enter so that it works when on a shift+enter line and when on a shift+enter line that starts with a new block

# 1/25/26 (Saturday & Sunday) -- Week 3
- added global store
- added overlay canvas that covers the whole screen and is always accessible through the global store
- added data-ab, data-b, and data-tb (any-block, block, text-block) attrs to text parts and blocks
- added data-bid attr to blocks
- added getId() to all blocks and text parts that get added automatically as classes on parts and blocks
- added getPartByElm() to note that works for any nested level of structure
- added getBlockbyElm() to note that works for any nested level of structure
- fixed removeBlock() so that it actually removes from the note's blockMap

- added new sel system (only visual/computation so far -- using new canvas chunking method)
    - fixed so that clicking anywhere without dragging with cursor clears the selection
    - fixed selection disappearing after scrolling
    - fixed selection drag so that it only fires at most 60fps
    - added clearSel() and drawSel() functions to clear the global selection canvas and draw to it based on computed selection rects
        - selections are translucent blue overlay rectangles at the moment
    - selections are only rendered if within the viewport
    - selections are redrawn correctly when you scroll the page
    - added "normalizeSelection" function to pass in start and end part and index and then it flips them if necessary to be in the right order
        - this means you can drag selections backwards now
    - added "getSelectableNodesInRange" function that uses a tree walker to go through all of the nodes/elms within the selection and return them, it will get all the text nodes of TB_Text, and then the elements for blocks (excluding B_Text) and non TB_Text parts
    - added "getTextRects" function which takes in a node, startI, endI, and gives back all the selection rects
    - added "getSelectionRects" which takes in the start and end parts and indexes, uses the previous functions to eventually return rects for everything within the selection
        - for non TB_Text, it uses a block/text part's .getInlineRects() method to return back a custom selection rect if it has one
            - currently this is only used for the B_Image but needs tweaking
    - fixed up compNewSel() so that it uses these new things and properly makes a fast, good, versitile and controllable selection that's super fast and doesn't cook the computer!
    - added custom selection bounds for TB_Icon so they appear highlighted properly
    - added saveSel, clearSel, and tmpSel to Cursor2 for controlling the actual stored selection bounds

- added "comparePaths" function to compare the paths of two blocks to see if the second one is after or before the first
- added getInlineRects() function to all blocks, returns [] by default
- added getElm() function to all blocks which queries the document (maybe should be changed to the note's editor) and returns back the element of the block with it's corresponding bid
    - so no need for .span issues now and this works for blocks!
- added getSpan() equivalent for spans
- fixed backspace() function to have isDelete true when it is delete
    - delete now completely ignores the decrease indent which fixes a lot of bugs and makes it feel a lot more natural

# 1/26/26 (Monday)
- testing with making B_Image support multiple lines but decided to revert to just single line (still supports shift+enter lines though)
- fixed the table to be full width (but the cells don't behave well yet)
- added flagUpdateSel() to Cursor2 which will trigger a recomp of the selection
    - this is used after formatting and deleting from selection
- fixed sel to be saved and computed in more accurate times now
- fixed selection to actually clear (the rect cache) when calling clearSel() in the editor
- fixed comp sel rects to exit and not clear when Cursor2.tmpSel is disabled
- fixed other minor glitches with selection rect calculation
- tidied up and removed some comments from various places
- fixed getSelectableNodesInRange to be more accurate
- fixed moveTo() in cases where it was trying to move a B_TextPart into a non B_Text, which is invalid, and would happen if pressing enter within the caption of B_Image
    - for now it checks from the end if it has any B_Text children and inserts them there at the end, otherwise it will create a new B_Text and insert that at the end
- fixed getElm() and getSpan() and all other occurranced to query from the editor instead of the global document
- added getRootBlock() method to get the root block of a block/textPart not including the root note
- added exists() and partExists() to check if they are actually in the page by checking if they are in the partMap/blockMap cache
- added utility with() function to blocks
- added canMovePartsInto() function to optionally allow certain blocks to prevent being moved into when pressing backspace
    - this fixes the bug of pressing backspace at the start of the last line of the note, it shouldn't move into the last cell of the table and prior the entire line was deleted
- added ContainerBlock abstract class for help with new blocks that have lists of children
- added temporary /image to create an image block somewhere with blank caption
- fixed TextPart's when having setText("") that would delete the text part itself now use removeSelf() instead of removeChild() which now will properly call a onChildWasRemoved() event
    - this fixes the bug of lists not properly deleting when all their text was gone
- fixed pressing backspace at beginning of doc/note so it doesn't do anything
- fixed pressing delete at end of doc/note so it doesn't do anything
- fixed deleting emojis so they delete the whole thing now, both backspace and delete
- fixed various bugs where a 1 frame delay was needed
- fixed B_Image to have it's "keep caption when everything was deleted" to properly now be in onChildWasRemoved()
- removed node fields from tmpSel and added part fields so they're now computed and don't require a delay to make sure the node is in the doc
- removed saveSel's reliance on browser selection and is now based on startPart and part
- added helper validateMoveBy() which is a wrapper that returns true or false based on if you moved or not
- fixed moveBy to not run if there is no current node or part
- fixed goToPart to check to make sure the node actually exists (prevents throwing an error or getting the cursor stuck in those situtations)
- fixed moveToCursor() core cursor method to not rely on browser selection anymore
- fixed getPartByNode to account for TB_Icon which is actually an element with pid directly on it
- replaced the old list in note demo to use new list system with plain indents
- added alt+e to debug getEditRegions()
- added alt+g as the current tmp way to delete from selection
    - alt+gg is the original algorithm that doesn't work
- fixed weird bug where pressing enter to move right side text to new line, backspace, then shift+enter, backspace would cause the caret to move into the next part instead of staying

- fixed applyFormatting to use the new selection system
    - also fixed it to properly make sure the cursor ends in the right location correctly in the new parts created
    - also accounts for starts of blocks, starts of parts, ends of parts, ends of blocks, around and right on boundaries, many nested parts
    - formatting should work pretty good now!
- completely rewrote getEditRegions() to properly and accurately use the new selection system ^^^
- added from? arg to makeLineAbove and below if you don't want to use the default which is the current block at the caret
- added makeGlobalLineAbove and below which ctrl+enter and ctrl+shift+enter now use
- added backspaceSel() on Cursor2 to delete all text parts within the selection
    - i've tested this quite a bit and it seems to work in all cases that i've tried but there still might be bugs and feels risky every time i use it hahaha
    - it uses the getEditRegions() method and works across the same boundary issues and ranges listed above for formatting
    - also properly puts the caret into the right location afterward
    - auto deselects afterward

# 1/27/26 (Tuesday)
- added drag composable but not used yet
- fixed B_Table to fixed layout so things don't get shifted when typing in the table
- added column objects to table and their widths get respected in the html with colgroup based on those values
- fixed table cell component to have better styling and wrapping for text inside
- added TableColumn class with width, align, type, resizeable, hidden, color, and header (but currently only width actually works)
- columns now get created when the table gets created at a certain size
- added addColumn() and addRow() methods to B_Table
- changed Cursor2.add to be async and updated uses

- added TB_Icon2 and its component
    - component:
        - supports formatting (not italic)
        - visually shows the vue icon for now like the original icon part
        - hoverable/supports interaction like original icon part
        - supports placing the caret in the correct locations before and after itself, with any custom width of the icon/part itself
    - class/function:
        - prevents splitting itself
        - always keep it's text being one space character (invisible, expandable, and usable)
        - get properly ignored when within a coalescing region
        - when trying to type within the icon it prevents (auto move to the next part to type will be added soon hopefully)
        - you can now move up/down into the location of an icon's left or right side
        - icons can start on lines and caret can be placed corrected at start or end
        - icons can end lines
        - end works when sub lines end with icons
        - icons in a row are differentiated from each other
        - can click in the margin after a line that ends with an icon and it selects after the icon
        - arrow key movement arround icons that are on their own lines, end of sublines, start of sublines, multiple in a row, separated by 1 text wide character, shift+enter lines, all works without double presses or skips
        - caret is placed in the correct location visually no matter the width of the icon/part
        - caret is placed in the correct location functionally after its inserted
        - properally selectable

- added arg to .backspace() for checkForSel=true which detects if there is a current selection from cursor and if so, instead of backspacing just deleting the selection
    - (so alt+g no longer deletes from selection and backspace/delete will do this now)
- fixed placeCursorAt() to allow putting the caret onto not TB_Text components such as TB_Icon2 which extend TB_Text and rely on a span elm instead of text node
- fixed all occurrances of text changing to be done with setText() instead of text setter and made the text setter private for consistency
- added isCoalescable(), isEditable(), and isFormattable() to B_TextPart
    - isCoalescable will determine if at all it can be coalesced with
    - isEditable -- currently not used yet but should be an easy way to toggle setText() to not actually set anything to the text and not require a manual override like for TB_Icon2 at the moment
    - isFormattable determines if it's skipped by the applyFormatting algorithm
- added util cloneFormattingFrom(newPart) method to any TB_Text to copy all the formatting onto another part from another

- fixed Cursor2.saveSel() to detect when it's collapsed, even at boundaries, and so disable the selection
- added support to Cursor2.add() method to delete selection of text before adding if there was a selection
- added support to prevent auto move after add if the text didn't actually change after (it wasn't editable)
- tried to fix bug where being near the end of a sub line and at the start or end of an TB_Icon2 will cause pressing the down arrow key to not move or go down
    - it's complex and haven't figured out a solution yet
- fixed some areas of moveByVertical() to use part comparisons instead of nodes to add support for non-text TB_Text parts
    - fixes issues where you couldn't move up/down into the place of an icon
- rewrote a lot of the Cursor2.end() logic to support going to the end of a subline when it ends with a non-text part
- added helper Cursor2.setPosByPart(part,si) to auto set the node
- fixed applyFormatting() to filter out edits from getEditRegions() to only include the ones that pass isFormattable()
- optimized applyFormatting() to keep existing parts when their text content doesn't change in length instead of replacing everything with new cloned parts
- added isCoalescable() on either part to skip the coalescing operation even if one says yes and the other says no from canCoalesceWith()
- fixed getEditRegions() to filter out regions that have zero width
    - this fixed some bugs related to formatting text right up to icons but not including getting glitched
- fixed getCorrectNewNode() to support non-text parts
    - fixes issue of clicking in the margins after the end of lines selecting text at end of lines but not selecting non-text parts at end of lines
- fixed bug where selecting the entirety of a line and then typing to replace it would delete the entire block before it was needed to put the new text in
- temporarily made alt+g be the keybind to split the current location and add the new TB_Icon2 part at the current location
    - works at the start, end, in the middle, on its own, shift+enter lines, blank lines, and at boundaries
    - also moves the caret to the right location after inserting
- fixed bug where pressing delete at end of shift+enter line only moves to the next line without deleting
- fixed getPos() to fix/clamp itself instead of always complaining that the Cursor2.si position is out of range for the current part
    - this provides recovery for instances where the caret could get stuck and fall out of the note context

# 1/28/26 (Wednesday)
- changed normalizeSelect(), and getEditRegions() to return more information
- added Cursor2.normalizeSel() to not change the selection but normalize it if it exists
- fixed getEditRegions() to work in reverse by using normalizeSelection()
- fixed Cursor2.gotoPos() and .goto() so that it auto sets the part associated with the node if I forgot to set them at the same time
- fixed applying formatting in reverse dir cuasing caret to get stuck
- fixed formatting so that the caret gets placed at the ending mouse location properly when selection is reversed
- fixed minor glitch with formatting/selections when parts were reused
- bug: tried to fix but currently reverse selection after formatting works, and continues to work fine but the selection visually is wrong somehow (tried applying .normalizeSel() but doesn't seem to fix the problem even though the data is correct)
- fixed formatting when coalescing happens and replaces the current caret to not get stuck afterwards

# 1/29/26 (Thursday)
- fixed reverse selection when formatting causes selection visual only to be glitched (when not using coalescing)
- fixed various problems regarding normalizing selections
- replaced demo test icon with new TB_Icon2

# 1/30/26 (Friday)
update1:
- added test point system
- fixed selection not always updating from flag method because of conflicting update times
- fixed selection disappears after selection with coalescing (visually and functionally)
- fixed major bug where being near the end of a sub line and at the start or end of an TB_Icon2 will cause pressing the down arrow key to not move or go down
    - this has possibly breaking changes because it changes how up/down logic work but it's works perfectly fine for the demo note
- fixed selections that ended at a boundary would have a little extra bit of selection (from the min width) but now it only trims in non empty nodes
- added reverse:boolean property to Cursor.tmpSel
update2:
- fixed selections fully so when coalescing within itself, or around itself, or across multiple parts in reverse and forwards it still keeps the selection and cursor location in the correct location afterwards
- added support to type text before and after TB_Icon2 or other non editable TB_Text when to the left, right, or between multiple TB_Icon2 that come in a row

# 2/1/26 (Sunday) -- Week 4
- added Explorer pane (still work in progress)
    - this will be to view the current opened workspace's files and folders
- added first version of new virtual file system utility that can be hooked up to use a local workspace or a remote one on a server
    - currently partially implemented FileSystemAccessAPI for local one
- added ws (current workspace) to global store
- added some utility functions (removeFromList, removeFromListPred)
- fixed clearing the cursor's sel data to auto go ahead and remove the visual selection at the same time
- added selection to get cleared when moving the cursor with arrow keys or clicking
- fixed applying bold or underline which can shift the position of the caret to be placed in the right location afterwards
    - (does add another 1 frame delay though unfortunately)
- changed alt+f to clear formatting (or just reset to the defaults)
- fixed resizing or zooming the page to recalculate the caret position and selection to account for when wrapping moves things around

# 2/2/26 (Monday)
- fixed long single word lines to break instead of overflow out of the note
    - this seems to still work fine with the caret calculation surprisingly!
- added optional color prop to Cursor2
- added basic Icon vue component
- added note and color props to TestEditor.vue so there can be multiple note editors on the page at the same time that correspond to a particular note
    - also changed all occurrances of fetching the global note object to be referenced from either this prop or the note on the global cursor
- fixed drawing/computing selections so they don't when the cursor isn't on that note
- added noteId's and those are now placed on the elements in classes to query if needed
- added reload, go up a level, and path input box to the Explorer pane
    - also added load function which uses the new abstract file system (which is this case is only local files for now)
    - can read the files and folders of the particular path you're at (sorted and folders first)
    - can click on folders to go down a path to view items in there
    - go up goes back up a level
    - TMP: clicking on a file will clear the current note and replace it with a single part representing the string contents of the file
- added new path normalizing
- temporarily changed the note getter on Blocks/Parts to check up it's parent chain to get the note reference because it was having trouble getting the wrong reference to a note
- fixed some possible errors that could be thrown in various cases to not break the editor when they're thrown
- fixed saving selection to clear it when either the startPart or endPart are null
- added quick fix for when using the arrow keys and part is null but node is not, to refind and set the part based on node (fixes the caret getting stuck in certain cases)
- fixed typing and pressing arrow keys at the same time would sometimes cause the caret to lose it's location and get stuck
- fixed Note to keep one blank text block if all it's children were removed
- tried starting adding serialize note for saving but it was just freshly started
- fixed being able to type in regular input boxes without any keybinds being triggered from the editor
- added test second editor in horizontal layout but it's disabled for now

# 2/3/26 (Tuesday), 2/4/26 (Wednesday), 2/5/26 (Thursday), 2/6/26 (Friday)
## 2/3
- fixed selection container to be underneath menus like the Explorer pane - 2/3
- removed the red overlay from the sel canvas and instead modified the theme colors to match that - 2/3
- added working blink to cursor with fade animation - 2/3
- fixed clicking on places that would have the caret in a part different from where the cursor is - 2/3
- fixed multiple places to prevent selections and calculations from happening when the cursor isn't in that particular note - 2/3
- fixed bug where after switching caret to the second note and then clicking anywhere other than the first line of the first note wouldn't do anything and the caret wouldn't move there - 2/3 definitely
- fix getBlockByElm(), getPartByElm(), and getPartByNode() to only work within the current note - 2/3
- fixed using getElm() on note didn't actually return the note - 2/3

## 2/4
- changed placeCursorAt() to be async so that you could wait for if it needed to scroll the view in order to properly calculate the location but it doesn't seem to always work so i've disabled any actual waiting in there for now 2/4
- made real selection invisible (to mask when double clicking or triple clicking) - 2/4
- added support for when selection changes for real (from double clicking or triple clicking) it'll actually select that with my fake selection - 2/4
    - caret is then placed in the correct spot after too
- completely replaced Cursor.node with pure Cursor.part for calculations so .part is always defined and .node is just referencing that - 2/4
    - this required many changes and updates around the editor, heavily in moveBy(), moveByVertical(), and moveToCursor()
- fixed double clicking on the right side of icon was breaking the editor - 2/4
- fixed getSelectionRects() to not return any selection at all if either part wasn't able to be found - 2/4
- added SetTextResponse so setText() can return information, right now it returns if it's allowed to move afterward (used for cursor.add) - 2/4
- with this, fixed cases where adding shouldn't move forward - 2/4
- for now removed temporary spans getting created when a node doesn't exist, it seems fine without this but it's just disabled for now to be more predictable - 2/4
- fixed setTmpSel() to actually call flagUpdateSel() to visually show the change - 2/4
- fixed adding text before TB_Icon2 when it's on the start of a subline was being placed on the wrong side - 2/4
- finally fixed and updated cursor.part to be a B_TextPart, in the future to select other blocks i'll have a different variable to represent selected blocks which when defined will cause .part not to be valid or usable - 2/4
- rewrote quite a bit of moveToCursor() in order to support the new part focus instead of node focus for current location - 2/4
- added helper flag dontFocusCursor() so you can move without forcing a focus for use with reading native selections - 2/4
- fixed getPos() to be more leanient with types - 2/4
- added getPartPos() helper function to get client rect of a part with specified offset - 2/4

## 2/5
- added auto scrolling for when the caret moves and is close to the top of bottom of the screen - 2/5
    - it works with using the arrow keys moving up and down
        - works great mostly, works great upwards, but causing major jumping going downward in certain cases
    - also works with dragging while selecting to make large selections
        - works pretty good!
- fixed pressing down at the start of a line above one that had indentation would cause it to skip the first indented line and move to the one below - 2/5
- in fixing this, also fixed clicking above or below note before would select the very first position in the whole note but now if it's above it'll select anywhere in the first row corresponding to the x value and then below will do the same except for the last row of the note - 2/5
- fixed backspacing/deleting TB_Icon2 or non-text parts when they are the start of a chain of they or they are all by themselves on a line and fixed to make sure caret goes into the correct pos after, they previously required a valid text part to be after them in order to backspace - 2/5
- properly fixed backspacing across multiple blank lines and regular lines to leave the correct one remaining instead of just deleting the whole block - 2/5
    - this took many changes to the setText() of text parts and additional helper methods, seems to be fine for now
- fixed findNextPart() to properly return the cursor when it's done searching - 2/5
- fixed home() and end() so that they properly clear the selection when used - 2/5
- heavily fixed up serious random bugs with formatting - 2/5
- formatting now with also use coalesce after if needed and it's selection post recalculation is now purely handled by the coalesce function which also handles where cursor.part will go too based on reverse or not! - 2/5
- also fixed some issues where selection wouldn't get properly updated when formatting in certain situatons - 2/5
- fixed getEditRegions() would skip blank lines - 2/5
- fixed blank lines where backspacable - 2/5
- fully fixed issue where selecting and entirety of a block, or across multiple entire blocks wouldn't leave a space left and would just delete the whole parent, only one blank TB_Text should be left in one remaining B_Text even if multiple blocks are selected - 2/5

## 2/6
- it causes a visual problem so i just disabled it doing anything in those cases - 2/6
- fixed gotoPart to include clamping -- this fixed a weird issue that randomly popped up where you couldn't go left in table cells anymore haha - 2/6
- *fully fixed up selection post reclaculation after formatting/coalescing so that it should work perfect in nearly all cases! haven't found a broken case quite yet haha - 2/6
    - this should fix all cases and bugs previously known or found including disappearing selections in certain cases
    - and also now since it's purely calculated it works even when the whole selection isn't all in view!!
- fixed double clicking to select when on right side of non-text part to not do anything (it doesn't properly know where the node offsets are) - 2/6

# 2/9/26 (Monday) -- Week 5
- fixed moving up/down with caret to better auto scroll the page, and now works perfectly fine in the downward direction without skipping
- added dontAutoScroll:boolean to Cursor2 to fix the problem where pressing enter in a very large block would cause it to scroll at the way to the bottom of the original one

# 2/11/26 (Wednesday)
- opening .json files will now use the experimental UMM json parser v1 for opening files
- added writeFile() method to Workspace virtual file system and implemented it for Local
- added ctrl+s to actually save the file using both the new serializeNote() method as well as the workspace's writefile method to the root folder at demo.json

- started real file format for saving note files
    - refined it a couple times
- added customBID and customPID when creating new blocks/parts to have control over that
- added serializeBase, serialize, and parse to add blocks/parts (where needed for now)
- fixed case where getting .note on a block/part wouldn't return the note correctly in all cases and just the parent (if the parent wasn't a part of a note)
- changed id of B_Text to "txb" for text block so it didn't get confused with "txt" for text part for the block registry
- fixed some constructors of blocks/parts so default values would mean no extras
- added debug getStr() method to Note which gets the string (not necessarily in order) of all the text in the note
- added very basic Block/TextPart Registry for now with the major classes that are used
- added working (basically) serializeNote() for this v1 json format
    - it does seem to work decent!
    - it's not near as efficient as it could be but it's not terrible, tables make it go way up in size though
- added (ehhh) somewhat working open or parseNote() support for v1 json format
    - technically it opens visually correctly but it's very broken and not usable at all
    - resaving this broken opened file causes bad corruption and the file has lost lots of data

# 2/12/26 (Thursday)
- added indent to be stored for blocks in file format and parse correctly
- fixed "base" property in SerializeContext to properly be set before running the recursive serialization
- fixed so that all B_TextParts to include text parsing
- added /tabWxH shortcut to create a table with these dimensions
- changed B_TableCell to not automatically add a B_Text
- fixed B_Table to reset itself empty when parsing to be able to be creatable
- tried adding WIP addAfter and addBefore to B_Table but it isn't finished and not needed at the moment
- fixed bug where pressing right on blank shift enter lines at the end of a note caused max call stack exceeded -- now there's just a double press at the end
- added reference validity checker to serializing note but i haven't seen it come to use that yet
- fixed block registry to be better and work with typescript types properly
- added B_Table and B_TableCell to block registry
- added base to ParseContext to be used to allow parsing support for indent
- added an attempt to select the first text part of the doc when it's opened
- parsing just is hardcoded for now with adding children to parents and added B_Table and B_TableCell support for now
- fixed opening UMM v1 files were completely broken because I wasn't setting the block/part parents and the BIDs weren't correct
- *saving and opening files works pretty good now and I don't see any issues with it yet!

# 2/14/26 (Saturday)
- added static openPrompt() and openFromHandle() methods of opening a LocalWorkspace and added those to Explorer.vue
- when opening a workspace, auto load the first found file in the root dir, otherwise reset the current open file path
- added recent folders list to Explorer for now with reload button
- added recent folder system with IndexedDB and opening new folders gets saved in the list and they'll show up in the list on page load
- clicking on a recent folder item will then open that folder as a LocalWorkspace
- added button to remove recent folder from the list
- made Explorer just a little wider
- removed debug light blue nicks from TB_Text and TB_Icon2 so they are flush and clean now in the editor
- added more debug information to top of test note editor for it's path and which editor it's apart of (for future use)
- added IconButton component for now for some testing with smaller buttons
- added db.ts file with everything related to IndexedDB and stuff with the recent workspace folders
- added isSameFolder() and autoLoadFirstFile? to Workspace
- fixed saving file to save as demo.json into the current workspace that's open
- added openFiles:Note[] list to globalStore but i'm not sure if i'll keep it like this or not
    - this is used with a v-for now for note and note2 at the moment and then note gets its contents replaced when opening up a new file
- removed tmp custom rect selection of B_Image for now
- started adding ws? reference and path to Note for future use hopefully
- added Note.clear() to clear all of it's contents and leave a blank line in its place
- fixed demo note to auto focus in first location
- added init function for util to try to auto open the most recently opened workspace
- added tmp list of colors to be used for which index of notes that are opened

# 2/15/26 (Sunday) -- Week 6
- added JSZip-esm library for a package version of the umm format
- added working add file button to header
- added optional fill?:boolean property to Icon comp
- added working unsaved icon to TestEditor comp
- fixed up opening files to actually add a new note instead of replacing the global one
    - right now it removes the previous one you were in, so you can swap out either of the two editors
    - adding a new file adds a whole new editor (a new note pushed into the list)
- when opening/creating files the workspace and path get properly set
- added working .umm parsing with the zip structure
- changed highlighted active file opened in Explorer to be based on which note the cursor is in
- added resolveFileName() helper function
- added joinPath() helper function
- added zip support for saving files as .umm
- fixed some slight bugs with saving with multiple different files open
- added add list to removeFromList() helper function
- added saved?:boolean to note to signal if it's saved or not (visual showing at the top of TestEditor.vue)
- added simple applyAction() function to note which makes it unsaved in basically all places where that's possible at the moment
- added isEmptyAndRemovable() to check if a block/part is no longer valid and can be safely removed
    - for now implemented for all blocks (not parts) such that when their children are 0 they can be ignored when saving or opening files
    - currently it's only used when saving or opening and there still could be cases where you could have invalid empty blocks left in the editor which isn't good
- fixed onRemoveSelf() also recursively removing all children
- fixed removeBlock() so that it removes from the partMap if it was a part
- fixed moving parts or blocks to new locations would call remove (which would delete them from the block map) but then wouldn't put them back into the block map (same for part map)
    - this fixed a lot of bugs where saving after certain actions caused corrupted data (they weren't in the block map anymore)
- added detection into creating parts if they don't get added to the block map properly
- removed some old commented out code from coalesce region
- fixed one instance of onRemoveSelf() wasn't calling super
- added working selectAll() to cursor
- fixed auto scrolling toggling between start and end when applying formatting over the same region
    - this was essentially making it so coalescing doesn't apply auto scrolling
- fixed gotoPart() to automatically switch to the new parts note if it's in a different note
- fixed a critical bug where coalescing an entire block with blank blocks above and below would delete the empty blocks above and below
- changed default path of a note to ""
- added random 200 lorem lines to generate for demo note
- at this point in time a massive 2400 block file takes 20ms to save and 4000ms to open
- fixed auto focus on page load to note was broken again

# 2/17/26 (Tuesday)
- *first actual build*
- *week 6 will include the start of undo/redo*
- tested adding virtual scroller library so that not all blocks would be visible for a very large note
    - it technically worked some but things were broken like selection couldn't appear outside of what was loaded and formatting/coalescing couldn't either
- changed image caption to be lower opacity and then comes back to full when hovered over
- fixed setTmpSel where it wouldn't save in the same way as saveSel() (wasn't as updated)
- added _loopParts() helper function taken out from selectAll()
- added getFirstPart() and getLastPart() that use _loopParts()
- added lastX and dontSetLastX with proper functionality for remembering the horizontal column when moving up and down
- fixed triple clicking and going to end of note / start of note to be instant scrolling, now the only smooth scrolling is when dragging
- added moveByWord with most of the logic complete but not quite there yet (does support select)
- added moveSelStart and moveSelEnd utilities for making these movements support selection super easy
- added select support to moving by 1 character horizontally
- added ctrl+home and ctrl+end functionality and with select support too
- added select support to moveByVertical
- added select support to home/end
- moved regular enter logic into it's own method
- added tmp calcChangeRange() for my own take at a virtual scroller but it wasn't good, disabled
- added splitByDate() helper function for my own journal doc
    - tested the performance and it's only slightly smaller than extreme doc but it doesn't cause any lag at all
- fix vite config to make building actually work
- added bid key to the root level block list in note which fixed adding new lines and deleting lines being super, super laggy at the start of very long notes -- so this is now no longer a problem and the biggest performance issue with large notes is opening and dragging with selections

# 2/18/26 (Wednesday)
- added --sel-bg color css var to the theme, it's the same color as what the selection canvas uses
- fixed all instances of cursor in Cursor2 to properly use props.c instead
- added onPaste() event which currently just checks for images and will paste an image block with a tmp url to that image on it!
    - also, currently in the images folder of your current workspace a file is created with the name from the file path (if it's also in the clipboard) into that folder as a valid image file (eventually the image block will store a path to that file in the workspace so it can just grab it out of there to remember)
- fixed drag api to stop propagation
- added url:string propery to B_Image which gets used as src in the image element if defined
- added all styling and functionality to be able to drag to resize table columns
- fixed B_TableCell to have data-bid and data-ab and data-b attr on it, fixed getElm() not working for them
- added _updateExplorerFilesFlag so you can just call a function to update the explorer files list
- added getIcon() helper function with icons for png and umm files at the moment to the workspace files list
- lowered the opacity of file items labels slightly
- added alert to say you can't save a file unless a workspace is open
- added focusFirstPart() helper function to all blocks to search children until it finds the first part available to focus
- changed /tab to have to be the entire line, it also deletes that line properly, and then creates the table
- fixed table columns to properly save and parse from the file format
- added when backspacing anywhere in a table that is completely empty it will delete the table
- fixed newly added tables to create columns with explicit sizes that are based on the containers width (meaning tables in tables are scaled properly when created)
- fixed tables auto resizing columns still under certain sizes
- finished the rest of the logic for moveByWord() although there may be some issues with it
- modified moveByWord() to support backspace by word and delete by word

# 2/20/26 (Friday) - Alma's Day :)
- added the rest of things from my honors project proposal into the notes/backlog here
- added contextMenu to global store and made it show up in a global container in App.vue anywhere when it's defined and then when clicking in document for now it closes
    - currently simple dummy menu created when right clicking on note, or menu button
- added sel-card-bg and sel-card-on colors to theme for now to use with dropdowns
- added Dropdown types
- added dropdown component that works visually and supports icons and sub dropdowns
- added helpful ev and RetType utilities that make any field on the dropdown objects to be able to be raw values or functions that return the value needed
- added support for dropdowns to open left when past the edge of the screen but it doesn't seem to work anymore somehow lol
- made note slightly wider (500px to 600px)

- fixed when pasting images for when they don't have a filename/path in the clipboard to use image.png with timestamp data in there
- fixed when pasting images to paste them into an images folder relative to the current opened file's path

# 2/21/26 (Saturday)
- added url:string property to get parsed and serialized for B_Image
- added and implemented createFileURL and revokeFileURL for the virtual file system for local files (mainly to be used with images)
- changed url property of B_Image to represent a relative path to the image file in the virtual file system that it points to instead of being a literal url to an image
- started adding dynamic loading support to load a usuable version of the images into the image element but it doesn't work yet for some reason, complains saying invalid file name

# 2/23/26 (Monday) - Week 7
- created temp light theme and added that to the root html
- added dropdown hit container to the context menu dropdown
- added clearDD() to App.vue and to the global store
- now when right clicking on the note the contextmenu opens immediately (ondown) and can be closed with right click without automatically opening again (looking at you microsoft except vscode is good) so it feels much snappier and natural now
- added onclick() support to Dropdown items that send their own data back through as well as a context object
    - the ctx obj currently holds only if it should close after or not (default true) which you can change inside your callback to make this one conditionally not close after or not!
- reenabled some of the fancy styling of the wavy underline formatting
- finished pasting images they should work good now! (no loading animation though yet if it takes a long time)
    - caret gets placed in correct location afterwards
    - image loading later triggers a cursor.moveToCursor() to keep it in sync when the image pushes some of the view
    - you can paste png, jpg, jpeg, webp, gif (probably)!
    - *it actually all works and remembers and opens back correctly after you save!!!!
- fully fixed up the rest of loading the images in the note when reopening a note and when the url property changes it'll refetch the image from the virtual file system to load
- adding scrolling support to dropdowns when they go off the screen (makes nested dropdowns not work at the moment so i'll have to fix that)
- added nice drop shadow to dropdowns
- fixed cursor to be attached to newly opening note sooner (so we can position the cursor during loading)
- tweaked colors and sizing slightly in the Explorer panel
- added scrolling support to Explorer
- added file_icon_reg.ts and support for all of the known note and image file types right now to have an icon and color assigned to them and helper functions to get data based on file name
- fixed resolveFileName() to note include the dot on the extension part, configurable with arg
- added check in createFileURL() to reuse a url if it already exists at this path in the map
- temp set the mime type to everything opened with createFileURL() to be image/any to make it be viewable in img elements -- later i'll change this to use the file type reg types
- added mx,my to global store for use anywhere
- added comparePathsNeutral() to return 0 if they are the same length (fixes problems in copy with formatting)
- fixed "focusFirstPart" if the block it's called on is actually a part
- fixed indentBy to not apply any change if no change actually happened
- fixed indentBy to lower cap at 0 properly
- fixed indentBy to leave the cursor in the correct location instead of moving it to the start when changing
- changed /image to only work when that is the only thing written on that line
- added a dropdown menu with all the images in this note's image folder to show up when typing /image which when picking an image will be assigned to the new image block that you just created
- moved _loopParts and getFirstPart() and getLastPart() to be on note (still retained some of them on cursor for now but they use the note versions)
- added isStartOfBlock() and isEndOfBlock() helper methods to cursor
- added in depth walkBlocks() method to cursor that works similar to the tree walker except it walks the blocks/parts structure
- fixed some bugs with getBlockByElm() not returning the correct thing including being able to return the note (for use with walkBlocks())
- changed opening notes to place the caret at the bottom of the note instead of the start
- added ctrl+c copy with unformatted and formatted text (not fully complete but good enough for now)
    - uses walkBlocks() and accounts for text parts, text blocks, formatting, and indents with lists
    - it's pastable into google docs with unformatted and formatted correctly!!!
- fixed tab key to indent and shift+tab to deindent lists anywhere in them, if they are lists
- fixed when pressing ctrl+backspace in a list it'll get rid of all the indent

# 2/24/26 (Tuesday)
- !!*start of undo/redo but it's disabled for now bc i'm going to try to start the new system design tomorrow*
- replaced icon in Explorer with FileItemIcon comp that can have a ::before for the colored background but it's disabled for now
- started adding HistoryPanel but it's not in the page at the moment yet and very basic
- added temp util2.ts with a wait2 to allow importing core util without importing util.ts itself bc that imports other things... agh xD
- added history.ts, history_actions.ts, history_ops.ts
- *tried implementing my original idea for the system but it became too complicated*
- added core Hist class with many vars and methods already
- added core HistOp class with relevant methods
- added core HistAction class with relevant methods
- added CursorLoc and CursorSel types with helpers to save them on HistAction
- added "working" HO_AddText, HO_SetText, and HO_IndentBy but they aren't being used because I couldn't finish the system
- added HA_Type, and HA_IndentBy but they aren't used either
- *i have a new idea for a history system and i'll try to start that tomorrow*

# 2/25/26 (Wednesday)
- renamed history.ts to history_v1.ts and copied that into a new history.ts file for the newer history system idea
- added getBaseSerializeCtx() to util2 which returns just the base object
- fixed all addAfter() methods on blocks to support basic push into the array if the ref child specified wasn't in the children list
- added note reference to hist
- add temp debug alt+b to swap bold and underline on the current text part
- when the last workspace is auto opened it assigns the temp note to use that workspace so you can use images and stuff without having to open up an existing file
- fleshed out most ideas for new undo/redo system -- thanks God so much!
- start() and finish() on Hist should be mostly complete -- still need to do debouncing and timed logic
- added preStates map to hist but still need to write the logic to fill that in initially
- added HistChangeMode and the 3 types for those modes (modify, create, remove)
- added new HistAction class with timestamp, lastChangeAdded, preStates, and list of changes
- added addChange() method but it still needs some tweaking bc it's async to get block states so it needs some kind of wait system to guarantee that they get saved in order and that the hist can't finish this HA until all of the changes have been submitted
- added HA.finish() which should be pretty much done where it saves all the effected blocks into the HA's preStates and then updates the Hist's preStates with the new values
- added HA.undo() and HA.redo() which should be mostly complete -- might need checks to prevent it from going when it's already running

# 2/26/26 (Thursday)
- updated history panel to be based on the new system
- fixed minor issues with Hist.canAddToActions()
- added Hist.savePreStates()
- added spot and global spot to Hist
- added Hist.undo() and .redo() for use with keybinds that are based on the current spot
- added support for mergable HAs
- added proper deletion when adding to the hist when there are history actions that have been undone to clear those future ones
- added run loop on hist to check when delays and time elapsed has been met to finish hist actions
- added waitForFinish() system with finishing actions but i don't think it's really used honestly, maybe it might make a difference
- added canFinish():boolean to hist
- added getConfigData() helper function to get data out of the registry for different types of actions like "type" which is mergable
- fixed addChange() to not be able to run while the history system is doing other things
- added addChangeSync() (which is now the main and really only correct way to add things to the curHA now)
- added some opimizations to adding changes like removing previous modifies if you create or delete later
- added optimization for if here's a create/remove pair on the same block then remove both (this has been tweaked and fixed in later versions)
- fixed HA.finish() not being able to run again after it's already been finish and saved everything it needs to (it shouldn't be modifyable after the fact)
- added optimizations for clearing duplicates
- some small fixes with undo/redo
- fixed certain cases of undo/redo would case the site to freeze
- fixed states weren't sent correctly when restoring
- fixed preState map not getting updated when undoing/redoing
- fixed the order was wrong when undo/redo in certain cases (more cases fixed in later versions and should be pretty good now)
- added hist action registry to specify things like "type" is mergable and has a longer wait time
- added correct reactive history panel to the page now
- added getActiveHA() and addModifyChangeSync() helper methods to Block
- fixed (for now and later fixed in a newer update) creation of text parts with the history system
- fixed all instances of making child lists be private
- fixed all instances of addAfter() and addBefore() to properly be able to push elements when the reference part is undefined
- added remove() action and create() action to when blocks call removeSelf() and when their constructors are fired (this one is changed in a later update)
- added modify change to fire text content of a text part is changed
- fixed bug where formatting undo wouldn't work when only changing the formatting
    - this was fixed by changing how parse works in text parts to include defaults instead of only changing when the non default was specified
- added startHA() helper method to Cursor2
- added "type" hist action to start when adding text
- added "format_text" HA when applying formatting
- added modify changes when formatting changes
- fixed hist to properly be reactive
- added call to savePreStates() when default note is loaded or when a file is opened
- added addChildAtIndex() helper method
- added ctrl+z and ctrl+alt+z keybinds for undo/redo with hist
- *in this update you can type text and format it and it mostly works just fine with undo/redo*

# 2/27/26 (Friday)
- when pressing ctrl+z, instantly finish the current HA
- added support to undo with changing indents

# 2/28/26 (Saturday)
- added started field to note for it to not add stuff until this has been set to true after the note has properly loaded
- fixed all HAs seemed to be merable and many formats that happened in a row would blend together
- changed finish to skip adding anything if the changes list length was 0
- added stray modify, create, and remove when changes are added when there isn't an active HA
- added lastOccuranceOfThis optimization for changes in HAs
- fixed create/remove duplicates to be more specific to not take out moveTo changes by remove/creating
- fixed removing and creating blocks in hist that their parents are the note
- fixed error message to not show for incorrect child to add next to if you're in the last index position
- turned HAReg into a class instance that supports more flexible adding
- added optional T type to HAReg to add a bunch of stuff using your own custom union string type for predefined HA types
    - (still supports modding bc you can define whatever type you want or use a plain string with no autocomplete support)
- added support to specify array for multiple types you want to apply the same config to
- added HA types: "type" | "format_text" | 
    "line-above" | "line-below" |
    "shift-enter" | "enter" |
    "add-icon" |
    "de-indent" | "indent-by" |
    "backspace-word" | "backspace" | "delete-word" | "delete" |
    "add-image";
- type, backspace, and delete are the only mergable types at this moment

- added addCreateChangeSync() and addRemoveChangeSync() for stray-create and stray-remove and replaced all uses in util.ts to use these new versions
- removed the create change logic from the constructor of blocks and it's now in a method that's always fired when adding a block to another block
- added working onAdded(), onPostAdded(), onPostAdded_after, onPostAdded_before, and onChildAdded() to all blocks
- fixed all instances of addAfter and addBefore to call these functions properly
- changed how /image works to instead not create any image at all until you click the url you want so it all gets created at once
- fixed B_Text was only checking when empty when using addAfter() and not addBefore()
- made caption on B_Image private so it had methods that added changes to hist but it's going to need to be rewritten to support addAfter to add the caption, probably juts make it have multi line support
- added startHA for indent-by, line-above, line-below, shift+enter, enter, add-icon, de-indent, backspace-word, backspace, delete-word, and delete
    - all of these now work with the history undo/redo system
- added fix where if child was created before parent was then it auto rearrainges to the best of its ability in the changes list of an HA
- *in his update undo/redo works pretty good for nearly all cases without messing up but currently tables definitely don't work and B_Image works but gets messed up bc it's caption can't be loaded it's impossible to move the caret around there -- probably need to rewrite how children get loaded when undo/redo*
    - my idea is that there's a map with needed, and then when things get created that don't have a parent yet, put it in this map, and then every time you create something check the map for it's bid and if stuff is in that list there then append those pending children to this newly created block, and then run the same check logic on its children?
    - actually might not have to do the recursive version since you can append children without the parent having to be appended somewhere already

# 3/1/26 (Sunday) - Week 8
- replaced single caption item in B_Image with a list making it extend ContainerBlock instead of just Block
- made initCaption() now have to be manual wherever an image is created so it doesn't add extra ones when opening the note or undo/redoing
- added basic ability to paste basic text
- fixed adding text would only move by 1 character at a time instead of the length of what was pasted
- merged HA.undo and HA.redo together into one common HA.undoredo(mode) method
- added working preLoc, postLoc, preSel, postSel to HAs so they remember cursor position and selections correctly
- removed some error messages with undo/redo if they are known to be ok
- added hasRemoved system with undoredo to track children and parents that were deleted as a side effect of others being deleted
- added tmpChildren to delay creating elements until we reach the creation of their parent -- it still has the issue of create child -> modify child -> create parent -- this would have a problem since we can't modify the child yet, so just need to do a lookup in that map
- there's still bugs where deleting a text block with text parts in it isn't undoable, or well it is but somehow the reactivity gets lost weirdly enough
- fixed bug where adding an icon at the start of the text block, then undo/redo would place it at the end of the text block
- added backspace-line-start as it's own HA type so they get counted individually when backspacing to delete blank lines or shifting up text
- added remove-shorthand (not being used at the moment) and paste-text HA types
- added startsEmpty():boolean method to ContainerBlock which tests whether it can create the default blank line when it's created or not
    - right now this is set to always false, unless the note is still loading itself then it's true
- fixed ordering of creating an image with /image so that it first deletes the shorthand, then makes the image, so if you undo then it gets rid of the image and restores the shorthand
- *images work just fine with the undo/redo system now when pasting or with /image and even nested images within image's captions works and saves/opens correctly*
- added isPaste? arg to Cursor2.add() to change it to be a paste HA type instead of mergable type
- fixed removing a child from note wouldn't remove it from the block map bc it was missing this.removeBlock() in there haha

# 3/2/26 (Monday)
- added empty.png and image.svg for use with image blocks
- added lighten css var to dark and light theme (dark being the default for now)
- changed highlight background color to be better on both dark and light themes
- changed how underline formatting works by being in conjunction with strikethrough
- added Cursor2.inpText:string v-model'd with the cursor's input element -- this was used for a little bit but then any use of it was removed
- fixed dropdowns to have more z-index and not be scrollable for the time being -- maybe can have a propery if they're scrollable or not
- moved all formating variables from TB_Text into TB_Text.format now and updated all uses and vue components accordingly
- added strikethrough functionality, vars, and visuals
- added feature to image blocks where while loading they will appear as the image icon in the middle of a faded rectangle until they are finally loaded
- added feature to image blocks where it saved the aspect ratio of the loaded image when saving
    - this makes it so when opening the document again that had images in it, when the images finally load they won't push the document down and are instead smooth and seemless!!!
- changed how tables store their children to a flat list and updated the vue component accordingly (B_Table is now a ContainerBlock)
- added simple "Invalid table" message when the table doesn't have the correct number of children on it
- added edit-table HA and functionality so resizing columns on tables now works with undo/redo!
- updated the history panel to have scroll support and a faint line where the current spot is and then fade out the ones past the current spot
- updated TB_Icon2 to use the new .format
- fixed saving new files to auto update the explorer pane after creating
- added add-table HA and fixed up things so that adding tables now works with undo/redo!!
- added CustomHistChange but it's currently not used for anything and not fully implemented
- added dontRefillEmptys change when running the history system undoing or redoing so that empty elements are not created during this time (still might need to update random ones like B_Text might still have these on there)
(from util)
- added canAddChild() and canRemoveChild() to blocks (but they may not be fully working as intended and could have weird side effects potetially)
- added clearChildren() to blocks
- added boolean return type to onChildAdded() for preventing in some cases potentially
- can't add parts was only in addAfter so changed it to be called in both addAfter and addBefore
- fixed onRemoveSelf() to make a copy of the list it's deleting from as it loops through to fix issue where not every child would be deleted when deleting the parent
    - this fixed a lot of bugs and made the tables and images work better with undo/redo
    - also fixes issue where the only proper way to delete a block was to delete its last child first, now you can just delete the parent first and it's fine
- added getChildAt(i) method to blocks
- moved the remove block hist change to be recorded after all of a block's children are removed instead of before
    - this fixed images to be completely working now with undo redo!!!
- added slightly more type safety to block serialization
- reworked tables slightly to allow undo redo when creating tables
- changed when doing /image to add the image and delete the shorthand in the same step like before and it's much more natural now
- added getDefaultFormat() helper method to TB_Text
- changed table cell to not generate blank line when empty unless cursor.dontRefillEmpties is set to false
- *images and tables all work perfectly fine with undo/redo now but you can still press backspace at the start of a table cell which goes to the last cell and adds a backspace HA to the history -- in the next update i need to start working on the context tree system to check if i'm in a table cell at all, and if so then prevent pressing backspace at the start of a block*
- setupRowCols() is now needed to be called manually for tables instead of automatic in the constructor
- fixed tables when parsing to only regenerate their rows and columns when the w or h changes
    - this still needs work as adding new rows and columns would probably wipe the whole table
- fixed some more instances where there was direct modification of the block lists instead of using addChild()
- removed all of the custom movement logic from tables (still works the same haha as it should)
- added new applyTextFormatting2() method on cursor2 which takes in an array of TB_Text formatting keys to change
    - it scans through and based on the first one in the selection if that at the key is false then it will be set to true, otherwise it'll be set to false, and then apply that consistently across the whole selection of text parts
- then updated all toggle based formatting operations (meaning no color changes) to us applyTextFormatting2() which makes it feel much more natural and you can toggle bold and other things on and off now
- *still might be some bugs where adding a line/global line below will delete the thing you're in like when doing it in the start of a caption or start of table cell*
- changed add global line above and below to instead break out one parent above but have configurable root bool in args for old method
- now bc of addChild(), all of the types of blocks when running parseNote() use the exact same logic to load children so that's been condensed and now shouldn't need hard coding of blocks there
- changed opening note files again to go to the top instead of bottom for easier testing haha
- added ctrl+shift+k to just delete the current block you're in, and the current root block if you add alt (for testing right now as it doesn't fix the caret afterwards)
- added strikethrough text format support with ctrl+alt+s
- added support for strikethrough to copy formatted
- added experimental feature when pressing down arrow when there is no where for the cursor to go it'll make a blank line below (for end of document) -- still definitely needs revising and should probably be changed to just end of doc instead

# 3/4/26 (Wednesday)
- added tmp global iframe styling for use with paste with formatting
- added initial version of edit controls button for all BlockBase components with a dropdown menu that only has remove at the moment
- added noFormatting flag to paste in Cursor2 that depends on whether the shift key is held down or not
- fixed pasting where if it doesn't catch any custom check it'll try to paste without formating
- ctrl+v now will try to paste with formatting from text/html, and ctrl+shift+v will paste without formatting from any other text/ mime type found in the clipboard
- adding working paste with formatting
    - *still needs to be tweaked for iframe security!!! bc currently it's just open*
    - if pasting one line then it'll split a part and paste in the middle of that -- works at the start, end, and middle of lines
    - if pasting multiple lines then it will paste all of those in their own new B_Text blocks after whichever block you're currently in (same way that Notion works)
    - if pasting multiple lines into an essentially blank line first then that blank line is removed afterwards which makes it feel a lot more natural to use
(both pasting operations work fine with undo/redo)
- disabled vite HMR for now bc it was causing a lot of CPU spikes and a lot of increased ram usage
- added context_tree.ts with a ContextTree class, ContextCheckCtx, and CTVal
    - this version works enough to fix the backspace-line-start problem with table cells
    - technically has support for future use with table options in the toolbar when you are in a table
- added tmp ContextTreePanel which is replacing the HistoryPanel at the moment
    - it shows information about the _vals but i never made it reactive lol
- added isReplaceable() to all blocks for use with pasting multiline to known if it can delete the line you pasted into
- added cleanupChildren() to all blocks where it runs through all children and deletes the ones that are true for isEmptyAndRemovable()
- added getBlockPath() to all blocks where it gets the list of blocks of its parents up to note (not include note or itself)
- added applyContextCheck() to all blocks where they can change context values when its in the block path of a part that you went to
- added cases for isEmptyAndRemovable() to B_TextPart
- fixed serialization for blocks didn't happen when there was no span
- added cases for isReplaceable() to B_Text
- added applyContextCheck() to B_TableCell to always prevent backspaceLineStart when you are somewhere within a table cell -- hmm maybe this needs revision? like maybe when only part.parent.parent is the table cell then prevent it
- added working context and runCtx to Cursor2 with previous vars to only recalc when in a new location once even if you've moved lots of places
- added cusotmMoveByAmt arg to Cursor2.add() to fix a new bug where pressing shift+enter would cause the caret to move 1 character too far afterward
- renamed getCurBlock() to getElmCurBlock() on cursor and added getCurBlock() which does the same as this.part.getBlock()

# 3/5/26 (Thursday)
- fixed dropdown labels as function callbacks not working
- temp removed edit-controls from block base for now
    - did add logic to only show edit-controls on the current block you were in but it's disabled for now
- added right click menu when clicking on blocks
    - it has a simple info line and then a delete button that properly deletes the chosen block and recorrects the cursor
- removed global test context menu for now
- added userRemovable:boolean context tree val
- added dontAdd:boolean to Hist and blocks to temporarily disable adding actions to the history related to either this block or for the whole history in general
- added MoveHistChange and move HistChange type with proper working implementation for undo and redo
- fixed undo/redo to use skipOnChildRemoved bc it'll handle that anyways and prevents there being errors bc it tries to delete a block that it's already deleted (in some cases where the auto checker doesn't catch it)
- added use of dontCallRemoveSelf when deleting when using undo/redo for similar errors as above
- reverted back to the history panel in the HomeView
- added userRemovable():boolean to all blocks to make it be able to be removed with the context menu or not
- added isLast:boolean property to focusFirstPart() to allow focusing the last part instead
- changed focusFirstPart() to use the ._loopParts() helper function instead of a custom one (to support going to the last part)
- fixed .note and ._note on Note to return itself instead of undefined
- fixed cases in table cells where you couldn't backspace extras lines you created or ones in image captions within table cells -- now it's just the root line in a table cell
- updated the old B_List to be a ContainerBlock instead and it works decent with the current system but could be tweaked or work better (still going to keep the regular indent system for now bc it's simpler and works)
- fixed fixed when backspacing or pressing delete to move lines up would sometimes cause the caret to get stuck
- updated all instances of addAfter() and addBefore() to return a changed list but it's not being used anymore bc it wasn't really the problem
- updated Block.moveTo() to use the new MoveHistChange() and work for both parts as well as blocks with children
- added new addChildBeforeIndex() helper function (which is more natural)

# 3/6/26 (Friday)
- added data-theme="default-light" to index.html along with inline script to load theme before dom to prevent white flash
- removed old header from App.vue and added new one to HomeView.vue (for now)
- removed old theme css variables
- added new styles for buttons for now
- fixed double click to select word or triple click wasn't working bc it was being prevented by the right click menu
- temp removed transition of cursor for now again lol
- changed TestEditor to be flush with its background instead of having card styling and to be centered horizontally within its container with margin: 0px auto
- updated color used in text parts to be gotten from the new color registry
- updated B_Image to have an actual spinning progress activity instead of image icon when it hasn't loaded yet 
- added 1px left translation to B_Table which fixes some issues where pressing up to go into a table would move to the top row instead of bottom one -- still has issues of incorrect collision detection with nested tables
- tried to make Explorer be full height and sticky but not working lol, does sticky not work within a grid?
- added tmp Logo.vue
- added MainHeader with the logo component and basic add button but it doesn't work yet, just placeholder
- lowered max type wait time to 700ms which feels more normal
- added color registry system to cache colors for light and dark themes
    - when trying to get a color, if it doesn't exist in the cache then remap to light theme and dark theme variants and save that in the cache, otherwise just pull the corresponding color out based on which theme you have selected
- added color util functions from bing chat (but i didn't like the adjustColorForTheme one so i wrote my own using simple invert + 180deg hue rotate)
- added css vars for a bunch of various themes from bing chat
- added themes.ts file with theme reg but i'll probably rewrite it bc i don't like the format haha, it's too cumbersome
- re-enabling the 1 frame wait when using "- " to create a list fixed the 1 frame teleport problem with the cursor when it wasn't animated
- changed base and default color of regular text to be black instead of white
- changed the default green to be tamer at #2a2 instead of #0f0 (lime)
- updated all colors to be in hex (they need to be for the color registry)
- fixed (bandaid fix) for pinia store error when you move the mouse as the page loads
- fixed ctrl+c to not run when holding shift (it was overriding my ctrl+shift+c for debugging!)
- fixed copying to now work in the reverse selection direction
- default black text now takes the color of var(--color-text) from the theme by using the color registry to make it fix it a bit more
- fixed cursor in 2nd note to have its color from var(--color-text) so that it's white in dark theme and black in light theme which looks good!
- started trying to add some grid layout to HomeView.vue but it's still in progress and probably needs to be rewritten some
- fixed bug where being in image caption and pressing delete to move text into the caption would cause an error and the caret to get messed up
- updated most components to use new theme color css variables

# 3/7/26 (Saturday)
- changed styling of buttons to look less like vite-press and be softer kinda like Zorin's gnome themes
- added shadow on the main header and explorer to make the editor look like it's sunken in
- added generic add-custom to history types
- slightly changed some colors in the default light theme
- increase radius size from 5 to 7px
- changed theme type to be individual instead of grouped in pairs
- added support for theme-style to be set on index.html too for dark and light
- redid the grid for HomeView to be one grid and the header, explorer, and editors get positioned within that with proper scrolling support for both the editors and explorer!
- added working B_Toggle like from notion!
    - added working and styled component
    - opened prop that gets toggled when you click it (right now it's default to open and doesn't get saved so when you reopen the doc they all open)
        - probably should either not save this and make the default be closed (meaning when you reopen the note they'd all be closed -- this would also allow multiplayer to have independent states meaning when you opened/closed it that wouldn't affect the other person), OR have it save but ignore that property in multiplayer in the serialization and parsing maybe?
- added "> " shortcut to create a toggle
    - (currently can only be created when that is typed on it's own line with no other text)
- added support to auto open the toggle when a child has been added to the toggle
*IDEAS*
- when pressing backspace-line-start on the last item in a "ListBlock" (which could extend ContainerBlock), then break it out of the current block by moving it to one child after the toggle list block
- also could pair this with pressing tab at the start of a block that's right after a ListBlock and it could merge it in there to the end!!!

# 3/8/26 (Sunday) - Week 9
- added paper boat svg icon
- changed dropdown item to use IconPlate for more customization instead of just an icon
- changed icon and classes to be computed properties to be more flexible with custom DropdownItem types that may change these
- added loading, and multi DropdownItem types
    - "loading" auto adds italic font to label, and a progress_activity loading icon that is spinning
    - "multi" ignores every other property on this item and it's turned into a horizontal grid container instead
        - this exposes a multiItems:DropdownItem[] prop that then gets loaded into this horizontal list
            - this is currently used in the WorkspaceSwitcher comp for +Local and +Remote buttons on the same line
- changed hovering over items in dropdown to use --darken instead of bg-mute
- added item.shade styling but it's not used at the moment
- added styled scrollbars to the site but they may not be perfect in all cases and may be too skinny (bc i wanted the scrollbars to scale with the zoom but maybe that's bad)
- changed the styling of buttons for now to not have an accent border or text color when active
- changed styling of buttons to use --darken when hovering instead of bg-mute
- added vr element styling for the MainHeader
- made padding in dropdowns slightly more to be more consistent with the rest of the UI
- added .italic-note helper class that makes the text color mute and it be italic
- changed dropdowns background color to be color-bg instead of bg-soft
- added IconPlateData type with just an optional color prop at the moment
- added classes:string[], type, iconPlate, and multiItems to DropdownItem
- added WorkspaceSwitcher comp (doesn't function yet)
    - has loading indicator when the waiting takes too long
    - displays the list of all recent workspaces
    - currently displays the current active workspace with a random icon and is clickable to expose a dropdown with those things in it
- added IconPlate comp
- added dropdowns list to global store to add for a dropdown anywhere
- dropdowns list gets cleared with closeDropdowns() now
- added proper --lighten and --darken css vars
- fixed pressing escape to close dropdowns first and then clear selection (although I'm not sure if the clear selection actually works)

# 3/9/26 (Monday)
- added hr and vr DropdownItem type
    - "hr" just treats the whole thing as an hr that is properly styled
- restructured how dropdowns work to have a base version and then DropdownItemSuper implements the default dropdown item layout
    - this adds support for adding custom layouts easily for dropdown items
- added custom data with T type generic to DropdownItem type
- added bg? and autoColor? to IconPlateData
- made label optional on DropdownItems
- added noPointerEvents?, comp?, fullComp?, and custom? to DropdownItems
    - noPointerEvents prevents you from hovering or clicking on the item
    - comp changes the layout and can have core parts filled in with named slots
    - fullComp is a replacement for the whole item
- started adding custom layout comp for Workspace item in dropdown of switcher
- fixed loading and no projects labels in workspace switcher to show correctly and added better icons to the bottom buttons
- added optional dontOpenYet? arg to LocalWorkspace.openFromHandle() so it can create it without starting/opening the connection to the file system just yet
- added getHex(), getInvColor(), and getAutoColor() to color_util

# 3/10/26 (Tuesday)
- made workspace switcher actually work
- re-enabled animated cursor haha
- tried fixing the selection not updating during scroll but it doesn't work quite yet
    - this was caused by causing the layout to be nested grid based instead of floating in the body with global body scroll
- added temp stuff in HomeView.vue to try to fix scrolling problems with selection
- changed alt+d to use a slightly better for contrast orange color

# 3/14/26 (Saturday)
- made dropdown text size slightly larger
- fixed dropdowns to use min-width to be able to grow and made them larger
- fixed TestEditor and util so that scrolling in all cases now works and updates selection and properly uses he new cusom op and boom boundaries
- fixed B_Toggle to have a setOpened() method which will add to the history if needed
    - now it will open and close properly with the history in all cases that i tested
- added opened property to serialized data in B_Toggle so it'll remember if it was opened or closed
- did some testing with trying to get weird versions of emojis working that require a double press
- added getIndex() method to blocks
- fixed backspaceSel to disable refilling empties which fixed a bug where you couldn't delete selections that contained toggles with things inside
- added editorCont and getEditorCont() to Note in order to get the bounding container of the note (the container that's scrollable)
- redid grid layout in main page to make it better work and figured out how to make scrolling work good

# 3/17/26 (Tuesday)
- changed the tab name to just "UMM" (from UMM 3.0)
- added filled paper boat icon with black background
- changed the tab icon to be the filled paper boat icon with black background
- switched page background color to be --color-bg again instead of --color-bg-soft
    - now, everything in the interface is the same shade, which i kinda like better, it's simpler and less distracting, and easier for me
- fixed when pasting images when pasting into blank lines to auto remove the blank line
- fixed pasting multi-line formatted text within another block would cause wrong parent references and a broken editor state
- changed cursor to always just use the theme's accent color instead of red
- removed shadows from Explorer and MainHeader

- added FileStore which holds a list of all opened files (any file from the virtual file system whether it's a note or not) and also holds the active opened file
- added OpenedFile<\T> type
- changed clicking on files in Explorer to work with the new FileStore opened files list (which is the tab bar)
- added OpenedFilesList which is the top tab bar of your opened files which v-fors over the file store's opened files list
- added working open folder prompt support for clicking "Add Local" in workspace switcher dropdown

- added ...inPlace option to removeFromListPred helper function
- fixed bug where pressing enter in the middle of a line would cause the new starting line (which could have other parts in it) to start with a zero width space empty part no matter what, fixed by using cleanupChildren() after that line gets created

- added multiple animated emoji gifs from just an image search
- fixed bug where mousedown on scrollbar for note editor would cause the caret to move, causing an auto scroll in some cases
    - there's now a tolerance region, have to be within 50px of the right edge which stops mouse down events for the editor
- fixed onMouseUp in note editor causing unnecessary auto scrolling
- tried fixing scroll event listener related features with new LayoutManager system but couldn't figure it out yet (fixed in tomorrow's update)
- fixed issue where note's editor and editorCont weren't loaded when switching file tabs
- fixed issue where note wouldn't get focused when switching file tabs (unfortunately at the moment it doesn't remember scroll or cursor position, eventually i'll probably make it actually use KeepAlive so they stay active and remember and are fast)
- removed debug text from top of TestEditor
- fixed max-width to be on editor instead of editor-cont so that editor-cont and parent divs can be wider and contain parts that fit in the margins, making the scrollbar go to the page right edge and the note editor be in the middle of the page

- added file_layouts.ts with FileLayoutReg
    - currently maps .umm files to BasicNoteLayout and then all image extensions to ImageLayout
- added FileLayoutManager to load the correct vue layout components based on the active opened file
- added BasicNoteLayout which just uses the TestEditor like normal
- added ImageLayout which shows a centered fullscreen image when that file is opened
- added working save dot to opened files list items and fixed up styling
- added src property to B_Icon2 and working functionality in the component to use any url for the image, animated or not (also works with saving and opening)
- made the hover animation for B_Icon2 larger and icons in general larger and made the scale transition snappier as well as making sure it's a higher z-index when hovering now

- fixed revokeUrl in virtual file system to actually delete from cache haha
- added support for a brand new file to be auto loaded with a path and name and workspace and save directly to that without a picker
- added contents propertly to OpenedFile but i'm not sure if i'll ever use that
- added old --sel-* css color vars to all themes
- fixed placeCursorAt() to respect dontAutoScroll as well as not auto scrolling if the caret never moved from its previous location
- fixed B_Table wouldn't load with LayoutManager system
- fixed cursor when running _setPos operations to not autoscroll either if the caret never moved since the last update

- fixed moveByVertical when pressing down to skip locations that are in the exact same spot same part
    - this helps fix nearly all bugs where pressing down in a table would cause you not to move at all
- removed path:string from Note and added file?:OpenedFile<\Note> reference
- moved saved:boolean to be stored on the OpenedFile reference instead of Note so those are getters and setters now
- fixed running getEditor() could cause a null pointer exception and prevent the whole note from loading in some cases
- added pressing ctrl+shift+g to create a custom emoji at the current location with a MS fluent emoji src
- fixed pressing down arrow to make a new line below to actually only work if you are on the last line of Note's direct children (for now)
- changed the demo file to have it's references setup so it can be saved directly to the virtual file system without a file picker (maybe i'll revert this later)
- removed history panel visually
- removed layout-horz from HomeView.vue and made the note's default layout take up the whole container with the note editor itself right in the middle

# 3/18/26 (Wednesday)
- added ButtonType type and styling for type transparent (which is just no background when it's just sitting there, maybe flush would have been a better name?)
- added focused property to Cursor2 and blur timer logic so that when the cursor loses focus (keybinds don't work and you can't input text), then the cursor disappears, letting you know that
    - the timer is here so that when just clicking in the editor between a mousedown and mouseup you don't see it fade away during that time
- finally truly fixed scroll listener events working with the new LayoutManager system
- updated more cases where i missed updating to the new Note.scrollX and Note.scrollY utilities
- removed referenced span property from TextParts, now it's just computed
    - this is bc with the tabbed system unmounting notes they lose all their references, plus it's safer and more predictable this way
- added reset option to the dragAPI function to reset the start position so dx and dy go back to 0
- fully fixed switching between tabs to properly focus notes and when clicking multiple times on a tab to still keep it focused
- temporarily disabled autoLoadFirstFile when opening workspaces for now since the multi opened file system isn't complete
- fixed items in Explorer to properly be highlighted when the corresponding file is opened and active
- removed bold from Explorer items and fixed their hover and active states to be in line with the opened files tab bar
- fixed Explorer file items to properly be centered vertically with their icons
- moved OpenedFileItem into its own component from OpenedFileList
    - added fully working and complete and intuitive dragging support to rearrange the order of the tabs in real time as you drag
- added :key to opened file list so that they don't get uncessesarily rendered
- added basic horizontal overflow scrolling support to the opened files list bar
- added min-width to Workspace Switcher's current label so that the layout won't shift in most cases when switching workspaces
- started adding new addFile() option to MainHeader but it's not done yet
- added ButtonType option to IconButton.vue and fill which i had forgotten from before
- added FileOpenable interface which has just "onFileSelected:()=>void" at the moment
- added new GenericOpenableFile type which is equal to OpenedFile<\void | FileOpenable> which is quite a bit to type
- switched FileStore to use the new GenericOpenableFile and to call "onFileSelected()" everytime the file store's openFile() method is called, or every time you click on one of those tabs
    - currently Note uses this to make sure it's focused
- added check to not add a file to the opened files list if it's already in there
- fixed color util in both main functions to use the newish css color to hex converter when the inputed color string isn't in hex
    - this unfortunately still doesn't fix the problem when copy and pasting from google docs with formatted text makes the black/white text come out in the opposite color
- added proper TextPart.span computation (which is actually the first child of TextPart.getSpan())
    - TextPart.span is the one that holds the text
    - TextPart.getSpan() is the one that has the pid attr on it
    - Structure: .getSpan() -> .span -> .node
- fixed getEditorCont() returned the wrong value with the new LayoutManager system, now it searches upward until it finds the right one, no matter how nested it is

# 3/19/26 (Thursday)
- did some more experimenting with custom note chunk view but it's not ideal
    - it does make extremely large notes large significantly faster but there's too many issues with it
- added Explorer2 with two panes similar to OneNote except it can keep nesting
    - basic support but feels kinda glitchy, i'll probably change it to just one pane
- added ExplorerFileItem.vue based on old Explorer.vue and opens files when clicked and made their sizing better
- added ExplorerSubPane.vue for use with Explorer2 to render a list of items from a particular path
- added ExplorerSubPaneType (left/right)
- added working support to closing files from opened files list
- added onFileClosed() to Openable items
- added closeFile(), explorerPath, explorerRightPath, explorerMode, and gotoFolder to FileStore
- changed removeFromList and removeFromListPred helper functions to return back the i value that they calculated
- added getScrollBottom() helper function to Note
- added openNoteFileFromPath() global utility function

# 3/20/26 (Friday)
- fixed random null checks that happen when building
- cleaned up some imports and commented code
- added onevt(evt:string,...data:any[]) to DropdownItems for them to emit data back up
- fixed LayoutManager saying file type not supported when no file was even selected
- fixed Explorer2 to update when calling updateExplorerFiles()
- added feature (for now) so that when files are loaded in Explorer2 and there is none, and there are no opened files either, then auto open the demo note
- started adding right click menu for Explorer2 items but it's disabled for now
- fixed Explorer2 to not be selectable
- fixed Explorer2 back button to be styled better
- fixed OpenedFileItems to be width:max-content so they don't wrap
- added working ThemeSwitcher.vue
- added proper date to show up on recent workspace item list
- added remove button with *finally* proper reactivity to removing workspaces as well as removing all related opened files when closing it
- changed workspace switcher hover color back to --color-bg-mute to be consistent
- added +DEMO button to main header
- added theme switcher to the right side of the main header
- fixed main header button list to actually be vertically centered
- fixed IconButton to have icon on the left side
- added support for .has-text class on icon buttons to make them full width for now
- added helpful success returns to removeFolder() and saveFolder() in db.ts
- added recentFolder? reference to LocalWorkspace
- added helper returns to various functions in Workspaces
- added when opening a connection with a LocalWorkspace to store that RecentFolder obj onto the workspace (it holds information like time last modified and from the actual folder handle)
- fixed cases where you'd want to specify a default file name but wanted the rename thing to popup instead of instantly saving, or just making the path start with "#" will make it force putting a name to save
    - this still probably needs some fixing with some kind of universal file handle being on everything but not there yet
- removed rose-light and forest-dark theme for now bc accent color isn't used very much at the moment
- added reactive global themeMode var that's used with the theme switcher at the moment to make sure the light/dark mode icon is correct automatically
- temp disabled the starting of selecting non text blocks for images
- started selection of non text blocks for clicking with cursor (under placeCursorAt())
- changed tmpSel to be a getter only which gets _tmpSel (and in the future will return undef when blockSel is enabled)
- added blockSel that can hold a list of selected blocks
- fixed redoing with shift held down would sometimes cause a selection to get created that wasn't there before
- added "addFirstList?" option to Note.clear() to clear it without adding a line, simply clear it
- removed the global note and note2 objects (wow!)
- moved all demo setup into setupDemo(note,autoFocus) function
- added toggle and empty table to demo note as well as shorting the very long text passage
- disabled code that would auto hook the demo (global note obj) to the current workspace bc that doesn't apply anymore
- added global addFile(demo?) function
- added in HomeView, when no workspace is loaded, a menu in the middle gets loaded that says no workspace loaded and has a button to add a local workspace

# 3/21/26 (Saturday)
- added support for checklist (checked or not) and number (the index) indent types to BlockBase for global indent
- fixed iframe to be hidden when pasting with formatting
- fixed copying default colored text and pasting would just repeat the destinations formatting
- fixed pasting text from google docs or other sources that were black (default color) to be inverted
- added B_Checklist (and CB_Checklist) (but it's not currently used in favor of the checklist indent type)
- added B_Header (and CB_Header) with support for 1-6 levels
- added B_Li (and CB_Li) but it's not used currently, just for testing
- added SingleMediaBaseLayout
- changed ImageLayout to use this
- added AudioLayout and VideoLayout
- fixed centering and sizing to be better and work for audio and videos
- added loading indicator to Explorer2 item list when it takes longer than 200ms to load
- fixed when changing paths in Explorer2 to clear the items before loading the new ones to make it feel more intuitive and less flashing
- added "alwaysLoadDemo" localStorage option
- fixed Explorer2 to have fixed width (230px for now)
- added ExplorerPath component and added to Explorer2
- added working ExplorerPathItem
- ExplorerPath is good and working
    - auto scrolls to right when nav and scrollable
    - looks good
    - no layout shifts
    - clicking items change the path
- added CTB_Link that is clickable to open in new tab
    - currently you can click to open into a new tab
    - *the link is straight up in real time based on the text you type in there which is pretty cool actually
- added Checkbox.vue for general use and with custom indent type
- added CheckListItem.vue
- added LoadingIndicator.vue
- added audio to icon registry
- added explorerLoading to FileStore
- updated color registry get() to use themeMode.value to be slightly faster
- added indType, indI, indC to BlockCommonSerializedData
- added propagatable onNeighborChanged() event when blocks are added and removed (hopefully)
- added indentData with type, i, check to Blocks
    - added these to saving and loading
    - indent types [none,bullet,number,checklist]
- added indentData to be reset when indent gets set to 0
- added Block.c!:GenericEventCtx which will be setup for any event that gets called by "fireEvt"
    - only has "done" and "by" for now so you can tell it to stop propagating
- added onTab (not in use yet), onClearTab (not in use yet), onEmptyTextBlockEnter, and onNeighborChanged (fireEvt-able events)
- added _updateIndentInfo() to blocks which if it's a numbered list will search there backwards to figure out its "i" count value
    - it also will chain down to update siblings downward
- added fireEvt() to blocks to start these special events that have the context obj and the ability to propagate up and then stop once done is true
- tried adding onEmptyTextBlockEnter support to deindent to ContainerBlock (really a list kind of block), but it's buggy and not quite there yet
    - (this would be used for true containered lists, not BlockBase indent lists)
- added debug "* " to add B_Li -- this will be removed eventually, just for testing
- added working "#+ " to create headers 1-6 markdown style
- added debug "+ " to create true checklist
- added temp "+. " to change to checklist indent type and indent
- added "1. " to change to number indent type and indent
- fixed bug where text parts where saving their ENTIRE formatting object instead of only the non defaults to file
- added postInit() to Note but it's currently not used for anything
- added ctrl+k to simply add a new link after the current part

# 3/22/26 (Sunday) -- creation of the toolbar! -- also links
- removed create/remove optimization bc it caused a bug where pressing regular enter in middle of line that isn't at the top line and then undo/redoing would cause it to redo above instead of below
- fixed resizing images didn't work right in tables (still not perfect bc it doesn't account for padding of table cells)
- changed addChildAtIndex and BeforeIndex to support passing undef for i to put it at the end
- fixed fireEvt() to not fire if the note has finished loading yet
- added clearFormatting() to TB_Text
- added option to applyFormatting() for "dontExpand?" which changes how coalesce works after the formatting is done
- fixed expand in coalescing to actually do the right thing and disable the auto expand if it's set to false -- these things ultimately make formatting links work correctly
- added formatToNewPart() on Cursor2 which allows you to "format" a region and then take that region and turn it into a specified new part based on that data -- used for formatting as link
- added makeLink() and selectBlock() (selects the whole block) helpers methods to Cursor2
- cleaned up old postInit() logic
- make ctrl+k work to make a link from the selection

- added button type "accent" that uses the accent color
- added minWidth option to dropdown cont
- added autoBg? to IconPlateData
- added Toolbar! with styling and it looks great!!
    - it had most of the options still there from the start and most of the buttons works
- added ToolbarFormatOption component to auto detect when to highlight itself and work when toggling to properly apply formatting
- updated CTB_Icon2 to a lot of the new stuff added to TextPart
- added support to format with underline and strikethrough (also supports color) to Icon2!!
- added background color transition to buttons
- added ToggleIconButton component which can just be toggled on and off with accent type when it's toggled on
- fixed a couple more cases where numbered lists weren't properly updated
- added bg color option to text part formatting but it's not in use yet, and i didn't even test it yet and it's 3/27/26 when i'm filling this out hahaha xD
- added and implemented cloneWithText(), canCoalesceWith, and isCoalescable() to TextParts
- added includeCoalescable? option to formatToNewPart()
- added new center-cont in HomeView to hold the main scrollable file layout as well as the toolbar at the top which is it it's own grid space instead of overlaying the file layout container so that it won't cover up anything if something is really close to the top
    - this also opens up support for different file types to specifiy different toolbar types at the top but right now it's just set to the default one when it's a note file

# 3/23/26 (Monday) -- Color Swatches -- New fancy Theme Switcher with previews -- Better Dark Mode Color Conversion
- moved all root styles to .root instead of :root so they can be used in the theme switcher with previews for the themes without having to use iframes
- added individual hit container support for any dropdown that's created (added hitBg? to dropdown cont)
- added "multi-v" dropdown item type (multi but it's listed vertical instead of horizontal, basically like a subdropdown within the same dropdown, but it allows you to make grids within the dropdown --> for the color swatches)
- added id? to dropdown item if you want to try to select some of them from another (for now)
- added outline? to IconPlateData
- added iconOnly? to DropdownItem -> auto adds the class to the item so you don't have to do that manually
- added align, width, noShrink to DropdownItem
- added "input" type to DropdownItem with oninput() and onsubmit() events
- added auto focus to input type DropdownItems
- made border radius of dropdown items slightly better
- fixed paste iframe to have it's own css class so it doesn't affect other iframes (not sure why i didn't do this before)
- added styling for input:text
- fixed paste to better support the new indent stuff
- added much better calculation for moving dropdowns when they're off the right side of the screen -- but it's probably slightly problematic for nested dropdowns
- re-enabled scrolling in dropdowns -- this will be fine it's just sub dropdowns will be broken until they are pushed independently in the global cont for dropdowns
- added support for specifying "" for an icon which won't get rid of it but instead just put a hidden blank icon there that takes up the same amount of space
- added horizontal scrolling support to the editor if needed
- added resizing support for images with right side drag handle just like tables -- works with undo/redo and saving
- made the image caption be full opacity again (hmm just can't decide, it's helpful though bc it makes it easier to distinguish)
- added create folder dropdown to name the folder you want to create, with a dropdown and not a modal!
- added "create-buttons" to Explorer2 (Add Note and Add Folder) -- but only add folder works at the moment -- to add a folder to the currently opened folder
- fixed opening non note files would still create a note of their binary data read as text xD
- re-enabled and added support for right click menu for file items to delete them (files and folders)
- added new fancy theme switcher with previews
- added ThemeSwitcherItem component to render the previews
- added color swatch dropdown to Toolbar
- fixed toolbar to have flex-wrap to work even if your display is skinny
- added DropdownButton component -- to easily open a dropdown down from the bottom by just passing it in as a prop
- cleaned up IconPlate component
- added writeFolder(path), pathExists(path), and deleteItem(path) to Workspace
- fixed history so that finishing and adding to the history applies a change to the note so that it's now marked as unsaved
- added isColorBlack() util function and fixed other color functions to use the convert to hex function
- tweaked the to dark theme color conversion function to be a lot better now!! works really good now
- added global activeTheme ref so you can retrieve a reactive version of the active theme id anywhere
- added default value support to ev()
- removed onNeighborChanged() for now bc it causes lots of updates
- actually added w property to image blocks in this version
- added saving version of width clamping for images
- fixed pressing ctrl+a to only be prevented when in the editor?
- added openMediaFileFromPath() for opening non text files - or non note files (currently opening regular text files doesn't do anything at the moment)
- fixed adding new files with openNoteFromFile() to keep it reactive
- added support for preventing closing the page if there is an unsaved file open
- fixed toolbar to only show when a note specifically is opened

# 3/24/26 (Tuesday)
- added dontStartAction? to Hist so that you can disable starting new actions if you want only an outer one and none to make any sub starts (one cohesive piece that uses other pieces that add to the hist)
- added move-block-vertically type to hist actions
- fixed mx and my to not be reactive (hopefully) on global store
- added fix when loading notes that have indent != 0 but bullet type = none to be set to bullet (helpful for pasting lists bc i haven't updated that i don't think)
- added moveVertically() with support to move a single block or selection of blocks vertically using alt+arrow up and down
- added setters and getters for width on B_Image so that it can be clamped to 0.02 to 1 range
- added getBlocksInSelection() helper function to return a unique set of the blocks in a given text selection

- added wasValidMouseDown when clicking in TestEditor to prevent stray mouse up events from happening if the mouse down event was consumed by something else liking closing a dropdown menu (prevents auto scrolling or moving the caret to another location when you otherwise wouldn't want it to in these cases)
- fixed certains cases where clicking wouldn't clear the selection (and the caret and selection would be in a different place)
- switched color picker swatches to use oklch instead of hsl! -- they look pretty good!
- temp switched ToolbarFormatOption to a less accurate but simpler calculation
- fixed openFile() to return back the file you opened with the same type as what was passed in (with reactivity)
- fixed (hopefully) all final cases of missing reactivity with opened files thinking they aren't unsaved

- added working fill? to IconPlateData
- added working iconFilled? to DropdownItem
- added working submitBtn:{}, submitData:{placeholder?:string} to DropdownItem -- for "input" type dropdown items to have a submit button on the right that's auto hooked up to it
- added outline for focus-visible on buttons in the app
- added button scale animation when clicking! -- Thanks Eric it actually looks pretty good! and adds some more life to it
- fixed button type transparent and accent wouldn't work with .hold
- fully fixed rare bug where selections were invisible unless down by clicking and dragging
    - for this replaced the watcher for updateSelFlag() with watchEffect xD
- added border radius for B_Image
- fixed + Note button in Explorer2 to actually work now
- changed order in Explorer2 so + Note and + Folder now are at the top with the path widget under that
- changed folders in explorer to be filled icons instead which makes better contrast and looks better
- optimized switching between opened files slightly
- changed icon of workspace switcher and items to use new dual_screen icon that's filled which looks much better and slightly adjusted margin
- fixed the rest of the toolbar buttons to be type:transparent
- added button for adding custom emoji but forgot to implement it in this update xD
- added support for pressing space or enter when an IconButton is focused to activate it's mouse down event (for now)
- added small 3px gap between icon and text for icon button
- fixed up how saving works and when the name input needs to be given as well as cases where files are nested within folders
    - saving a new file now saves to whichever folder is currently open in the explorer
- changed accent color of default light theme to be a lot better! -- it looks great now!
- also change accent color of default dark theme but it needs to be tweaked a bit -- will be in a future update
- disabled warm-light and warm-dark themes for now
- removed saved setters and getters from Cursor2 because they had reactivity problems and fixed use cases accordingly
- fixed applyAction to properly update saved with reactivity
- added optional name option to addFile()

# 3/25/26 (Wednesday) -- awesome update with the new YouTube timestamped notes with B_Video!
- added check when pasting without formatting if it was a youtube link to embed that int he note with B_Video (also works with /video_url)
    - but for now the url has to include an & after the id or it won't work
- added extra padding (200px) to the bottom of the note doc
- added CB_Video with good styling and functionality
    - embed youtube video properly
    - list of timestamped notes under it
    - (currently only supports single timestamped notes and not ranges yet)
    - minus button to delete notes
    - expand button to switch using scroll or no scrolling (but it's buggy so it's disabled by default)
    - toggle button to show or hide list of notes -- works with undo/redo -- (opened by default)
    - (all of this supports undo/redo)
- added CB_VideoItem that shows the notes under it, it's a simple container block
- added B_Video
- added B_VideoItem
- added nice accent background to add Note button!
- added working functionality for the add custom emoji button on the toolbar
- removed original add file button from the header
- fixed auto scrolling when adding new lines in the editor
- added VideoType, VideoDataLocal, VideoDataYouTube, VideoSingleItem, VideoRangeItem types
- *B_Video with YouTube with non-range timestamped notes works great now!! with full undo/redo support and saving and opening too*
- added forceAutoScroll to Cursor2 but it's not used at the moment
- moved custom emoji add stuff into addAnimatedEmoji() helper function for now
- added mkcert() for https is localhost (bc i thought the youtube videos needed it but maybe it doesn't actually need that)

# 3/26/26 (Thursday)
- changed opening a new workspace to open a blank note instead of the demo
- changed theme switcher to not have clickable icons and just by default show the accented buttons
- changed logo to be the black background filled version to look a little better and work on both light theme and dark theme well and adjusted some spacing
- changed accent color in the default dark theme to be a little better
- fixed all dark mode themes where it mattered to make the contrast color to be dark instead of light to properly show up on accent buttons nicely
- changed the demo note to include the youtube link at the top (in prep for my first presentation)
- added different combinations of modifier keys to insert other animated emoji types at the moment - alt+g (basketball), shift+alt+g (thinking), ctrl+alt+g (thumbs up)

# 3/27/26 (Friday)
- added checkPath(), and init() to server side
- added basic /get endpoint just for testing but not done yet to server side
- (probably going to need to move the server into it's own repo)
- started adding RemoteWorkspace but definitely not done
- added global server_url var to frontend

# 3/30/26 (Monday)
- fixed auto scroll to make 200px up from the bottom the region that it always keeps above, but fixed it so that when clicking it won't auto scroll (actually making it possible to put the cursor there)
- disabled the moveVertically code to not try to detect putting into containers
- fixed B_Text to only allow adding B_TextPart children
- added bottomScrollPadding var to note and the bottom get methods now factor that in
- added alt+right to move selected blocks to the end of the children list of the parent-able block previous of it
- added alt+left to move selected blocks out of the current parent block

# 4/1/26 (Wednesday)
- 

# 4/2/26 (Thursday)
- 

---

# 4/5/26 (Sunday)
- God will you take care of me?

# 4/8/26 (Wednesday)
- add presentation link to demo note