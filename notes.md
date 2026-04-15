# random
- a nice contrasty dark theme blue for THA: #00abff
- insane pink color in light theme: #fe0190
- headers with white light theme and these colors oh boy: #436ef1, #00ae7f

- 162.8 (total hours for Asus)
- 149 (hours total Surface)
311.8
-> 312 hours total so far (3/26/25)


- 87+74+35+42+60+17+17+49+9+14+20+49+38+22+15+37+14+51+52 = 702 songs from 20 albums of Infinity Nikki

-  /[\u200B-\u200F\u2060\uFEFF\u180E]/ 
    - all zero width chars
    
- PaulxT - ws_7kStbX0R

---
# todo (backlog)
- undo/redo
- saving
- selections
- enter in middle of line - [DONE!] - MOSTLY! - 1/22/26
- enter in start of line - [DONE!] - 1/21/26
- backspace at start of line (function) - [DONE!] - 1/22/26
- backspace at start of line (error/bug) - [DONE!] - 1/11/26
- copy formatted
- paste formatted
- ctrl+enter - [DONE!] - 1/11/26
- ctrl+shift+enter - [DONE!] - 1/11/26
- auto using coalescing when applying formatting
- new types of lists - *started* - 1/22/26
- context tree? for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point
- delete key - [] - partially 1/11/26
    - [DONE!] - 1/22/26 - still may be some bugs here and there
- move by word
- auto scroll to where cursor goes (maybe?)
- fix double press at end of doc
- fix error at start of doc - [DONE!] - 1/11/26
- fix error when clicking on custom icon - [DONE!] - 1/23/26
- fix backspacing into custom icon - [DONE!] - 1/11/26 - i think
- fix deleting into custom icon - [DONE!] - 1/11/26 - probably but i thought i was broken, it's working at least in 1/21/26 update
- make add after return a boolean to not actually add the thing if it fails
- fix adding a line after B_Image
- bug: text parts starting on new shift+enter lines could require double press - [DONE!] - 1/21/26 (hopefully!)

# todo (backlog) -- week 2
- selections
- fix adding a line after B_Image
- move by word
- auto using coalescing when applying formatting
- new types of lists - *started* - 1/22/26
- undo/redo
- saving
- copy formatted
- paste formatted
- auto scroll to where cursor goes (maybe?)
- fix double press at end of doc
- context tree? for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point
- delete key - [] - partially 1/11/26
    - [DONE!] - 1/22/26 - still may be some bugs here and there

## finished
- fix error at start of doc - [DONE!] - 1/11/26
- fix error when clicking on custom icon - [DONE!] - 1/23/26
- fix backspacing into custom icon - [DONE!] - 1/11/26 - i think
- fix deleting into custom icon - [DONE!] - 1/11/26 - probably but i thought i was broken, it's working at least in 1/21/26 update
- make add after return a boolean to not actually add the thing if it fails
- bug: text parts starting on new shift+enter lines could require double press - [DONE!] - 1/21/26 (hopefully!)
- enter in middle of line - [DONE!] - 1/23/26
- enter in start of line - [DONE!] - 1/21/26
- backspace at start of line (function) - [DONE!] - 1/22/26
- backspace at start of line (error/bug) - [DONE!] - 1/11/26
- ctrl+enter - [DONE!] - 1/11/26
- ctrl+shift+enter - [DONE!] - 1/11/26

# todo (backlog) -- week 3
- selections
    - 🆕 double click to select word
    - 🆕 triple click to select block
- move by word
- 🆕 drag system - *started* - 1/27/26
- new types of lists - *started* - 1/22/26
- undo/redo
    - 🆕 probably going to do this globally? i want to do it local per opened file but not sure how to integrate that with undo/redo of pasting or duplicating or deleting files in the explorer pane
- saving
- copy unformatted
- paste unformatted
- copy formatted
- paste formatted
- 🆕 clean up system to prevent the need of 1 frame delays are various locations
- auto scroll to where cursor goes (maybe?)
- context tree? for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point

## finished
- delete key - [DONE!] - should be mostly fully done now! 1/25/26
    - some minor things like at the end of the doc it works like backspace, when pressing backspace and can't within table cell, it moves right then back (with 1 frame delay) so you see it move back and forth
- selections
    - visual/calculation - [MOSTLY-DONE!] - 1/25/26

- 🆕 fix make line above and below break out of the container - [DONE!] - 1/26/26
- 🆕 deleting only deletes the right surrogate of an emoji - [DONE!] - 1/26/26
- fix double press at end of doc - [DONE!] - the problem seems to have disappeared (checked 1/26/26)
    - if the table is the last thing and you are in the last cell, there is still a double press at the end
- 🆕 fix pressing backspace at start of note - [DONE!] - 1/26/26
- 🆕 fix pressing delete at end of note - [DONE!] - except for note above - 1/26/26
- fix adding a line after B_Image - [DONE!] - 1/26/26
- 🆕 fixed backspacing to move text into non B_Text block, like B_Image (approximates but does a decent job for now!) - [DONE!] - 1/26/26
- 🆕 fixed backspacing line into table so that it prevents it and the entire line doesn't just disappear - [DONE!] - 1/26/26
- selections
    - backspace selection - [DONE!] - seems to be working pretty good! and in many cases and edge cases as well! still needs more testing though (Alt+G at the moment) - 1/26/26
        - 🆕 auto cursor correction afterwards is done too and automatically deselects selection - [DONE!] - 1/26/26
    - formatting - [DONE!] - should be pretty good and working hopefully! - 1/26/26
        - 🆕 fix selection to keep working after formatting applied - [DONE!] - hopefully! - 1/26/26
    - auto using coalescing when applying formatting - [MOSTLY-DONE!] partially! from some random previous day (checked on 1/26/26)

- 🆕 fix the issue of selecting a whole line and replacing with text, we want it to just delete the text in this case, not merge up the one below (still happens with deleting but that's alright) - [DONE!] - 1/27/26
- 🆕 bug: pressing delete at end of shift+enter line only moves to the next line without deleting - [DONE!] - 1/27/26
- (many other various additions and fixes in the changelog for 1/27/26)

- 🆕 bug: after formatting if caret was in coalesced region, the caret is glitched until clicking again, or in wrong location when using arrow keys - [DONE!] - 1/28/26
- 🆕 bug: editing using selections with getEditRegions() doesn't work when the selection is in reverse direction - [DONE!] - 1/28/26
- 🆕 bug: fix applying formatting in reverse selection dir causing caret to get stuck (part wasn't being set) - [DONE!] - 1/28/26
- selections
    - replace when type - [DONE!] - seems good! - 1/27/26

- selections
    - 🆕 bug: reverse selection when formatting causes selection visual only to be glitched (when not using coalescing) - [DONE!] - 1/29/26

- selections
    - 🆕 bug: selection disappears after selection with coalescing (visually and functionally) - [DONE!] - 1/30/26
- 🆕 bug: being near the end of a sub line and at the start or end of an TB_Icon2 will cause pressing the down arrow key to not move or go down - [DONE!] - 1/30/26
- 🆕 (custom non-text part system is being replaced by a new system with TB_Icon2 as extensions of text parts instead of replacements)
    - complete enough for now 1/27/26 - 1/30/26 - [DONE!] - 1/30/26
    - 🆕 typing after/before non TB_Text - [DONE!] - 1/30/26

## rejected
- ❌ breaks editor when B_Text starts with a non TB_Text part like the custom icon - *deprecated and being replaced with new icon2 system*


# todo (backlog) -- week 4
- saving/opening (File System)
    - universal file system (for local and remote) - *started* - 2/1/26
    - core structure for modular file format for notes

    - open (local) - *basic* - 2/2/26
    - save (local)
    
    - open (remote)
    - save (remote)

- selections
    - bug: auto scroll down when moving down goes too far but going up works just fine when off screen

- drag system - *started* - 1/27/26

- undo/redo
    - probably going to do this globally? i want to do it local per opened file but not sure how to integrate that with undo/redo of pasting or duplicating or deleting files in the explorer pane
    
- copy/paste
    - copy unformatted
    - paste unformatted
    - copy formatted
    - paste formatted
    
- move by word

- context tree? for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point

## finished

- new types of lists - *started* - [DONE!] - 1/22/26
    - i had this marked as just started but technically it achieved what i wanted it to do at the time of adding it

- add support for multiple note editors on the page at once and switch between them - [DONE!] - 2/2/26

- selections
    - double click to select word - [DONE!] - 2/4/26
    - triple click to select block - [DONE!] - 2/4/26

- selections
    - bug: selecting a whole line and backspacing will delete the entire block instead of leaving it with one empty space, more bugs also when applying across multiple blocks in certain cases where it covers the entirety of a block - [DONE!] - 2/5/26
    - bug: can't delete blank lines - [DONE!] - 2/5/26
    - moving up/down with arrow keys auto scrolls - [DONE!] - 2/5/26 - still could potentially be buggy
    - dragging while selecting auto scrolls, allowing you to select larger areas than the screen size - [DONE!] - 2/5/26
    - fixed deleting TB_Icon2 on start of line to actually be deletable when there isn't any text after it - [DONE!] - 2/5/26
    - fixed deleting multiple blank lines didn't leave the caret in the right spot and sometimes forgot a line - [DONE!] - 2/5/26
    - bug: selecting down past the end of the doc moves the caret up to the top as well as proper x caret alignment when clicking above top or past bottom - [DONE!] - 2/5/26
- auto scroll to where cursor goes - [DONE!] - 2/5/26

- selections
    - bug: formatting over very larger area larger than screen size will cause the selection to not be correct afterwards (can't calculate properly with checks happening outside viewport) - [DONE!] - 2/6/26
    - bug:Jnot being able to move left in table cells... and something else i feel like, yeah the whole coalesce post sel algo - [DONE!] - 2/6/26

## rejected
- ❌ clean up system to prevent the need of 1 frame delays are various locations - *rejected bc it's not possible without a major rewrite, animating the cursor is good enough*

# todo (backlog) -- week 5
- saving/opening (File System)    
    - open (remote)
    - save (remote)

- toolbar

- drag system - *started* - 1/27/26

- bug: pressing up on top line causes caret to move to pos 1 in the first line but only visually, using the arrow keys makes it move from its original location, and calling cursor.moveToCursor() afterwards makes it go back to it's visually correct position

- undo/redo
    - probably going to do this globally? i want to do it local per opened file but not sure how to integrate that with undo/redo of pasting or duplicating or deleting files in the explorer pane
        - probably will do it per file open and when a global evt happens that gets added in there but as a global evt and you can undo or redo it there, but if you undo it then in all other files that are open you must remove all global evts after the point at which this one was done - maybe? this could work but hmm
    
- copy/paste
    - copy unformatted
    - paste unformatted
    - copy formatted
    - paste formatted
    
- move by word

- context tree? for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point

## finished
- selections
    - bug: auto scroll down when moving down goes too far but going up works just fine when off screen - [DONE!] - 2/10/26
    - bug: when pressing enter to split a large block it would auto scroll to the end of the long block just created - [DONE!] - 2/10/26

- saving/opening (File System)
    - core structure for modular file format for notes - [DONE!] - 2/12/26 - i think it's pretty good for now, it can have more optimizations but the core structure is decent
    - open (local) - [DONE!] - 2/12/26
    - save (local) - [DONE!] - 2/11/26
    - universal file system (for local and remote) - [DONE-enough-for-now] - 2/1/26

## rejected

# todo (backlog) -- week 6

- copy/paste
    - paste images - *MOSTLY DONE* - 2/18/26
    - copy unformatted
    - paste unformatted
    - copy formatted
    - paste formatted

- undo/redo
    - probably going to do this globally? i want to do it local per opened file but not sure how to integrate that with undo/redo of pasting or duplicating or deleting files in the explorer pane
        - probably will do it per file open and when a global evt happens that gets added in there but as a global evt and you can undo or redo it there, but if you undo it then in all other files that are open you must remove all global evts after the point at which this one was done - maybe? this could work but hmm

- toolbar

- saving/opening (File System)    
    - open (remote)
    - save (remote)

- explorer operations
    - rename
    - create folder
    - move item
- tab bar for multiple notes open at same time
- to-do / checkable list block
- view regular files
    - video
    - audio
    - image
    - text file - *kinda done*

- multimedia widgets
    - audio block with timestamped notes
    - video block with timestamped notes
- templates/snippets for reusable structures
- emphasized text block/part that's copyable
- Inline Labels
    - (linked to parts or set of parts or a block potentially) -- colored indicator that's always shown in the left margin beside that block
- create list of tags globally or per folder

- be able to create tags on parts
- put tags on files/folders in explorer
- view a list of only parts/blocks that include that tag per file and also from anywhere in your workspace
    - (these have to be referenced blocks which aren't editable until you go to the note there, or it would have to in ram open the whole note doc to save that one maybe, hmm)

- create thread in popup off of a file/folder in explorer, part, or block
- chat with rich text messages in each doc
- ability to embed image as inline popup rather than taking up lots of space
- search within a specific file or everywhere

- Ability to embed a widget or part from one document in another, so it’s viewable in another place but stays up to date with the original
- Ability to create symbolic links within the folder and file structure or within note documents for quicker navigation
- Ability to draw on an infinite canvas with zooming and panning within the same note document
- Ability to create additional columns within a note document side by side, but it’s within the same document
- Ability to create custom emojis to use anywhere rich text can be written

- Real-time networking and collaboration with a Node.js server
- Connectors: ability to create other note content that is anchored positionally to a particular note part (a large table that appears off to the right of a section of text, outside the regular flow of the document, but its position is anchored to this section if the format ever changes)
- Ability to filter searches based on file type and properties about a file
- Ability to store data in lists and then dynamically create a table based on that data

- context tree? for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point

## finished
- bug: pressing up on top line causes caret to move to pos 1 in the first line but only visually, using the arrow keys makes it move from its original location, and calling cursor.moveToCursor() afterwards makes it go back to it's visually correct position - [DONE!] - 2/17/26
- arrow keys with selection - [DONE!] - 2/17/26
- move by word - [DONE!] - 2/17/26 -- still has some slight bugs where to doesn't go far enough around part bounaries
- move by word with selection - [DONE!] - 2/17/26
- ctrl+end & ctrl+home - [DONE!] - 2/17/26
- ctrl+home/end with selection - [DONE!] - 2/17/26

- backspace & delete by word - [DONE!] - 2/18/26

- drag system - [DONE!-enough-for-now] - 1/27/26 -- forgot to archive this but i never used it until now
- resizable table columns and better initial sizing - [DONE!] - 2/18/26
- table saves all data including column data - [DONE!] - 2/18/26

## rejected

# todo (backlog) -- week 7 (little bit from first day of week 8)

- copy/paste
    - paste formatted

- undo/redo
    - tables
    - global HAs
        - HAs that get pushed into the global list with a timestamp and when you undo or redo it checks if there are global ones more recent than the last most recent one in the current note's history and undoes/redoes that instead

- toolbar

- saving/opening (File System)    
    - open (remote)
    - save (remote)

- explorer operations
    - rename
    - create folder
    - move item
- tab bar for multiple notes open at same time
- to-do / checkable list block
- view regular files
    - video
    - audio
    - image
    - text file - *kinda done*

- multimedia widgets
    - audio block with timestamped notes
    - video block with timestamped notes
- templates/snippets for reusable structures
- emphasized text block/part that's copyable
- Inline Labels
    - (linked to parts or set of parts or a block potentially) -- colored indicator that's always shown in the left margin beside that block
- create list of tags globally or per folder

- be able to create tags on parts
- put tags on files/folders in explorer
- view a list of only parts/blocks that include that tag per file and also from anywhere in your workspace
    - (these have to be referenced blocks which aren't editable until you go to the note there, or it would have to in ram open the whole note doc to save that one maybe, hmm)

- create thread in popup off of a file/folder in explorer, part, or block
- chat with rich text messages in each doc
- ability to embed image as inline popup rather than taking up lots of space
- search within a specific file or everywhere

- Ability to embed a widget or part from one document in another, so it’s viewable in another place but stays up to date with the original
- Ability to create symbolic links within the folder and file structure or within note documents for quicker navigation
- Ability to draw on an infinite canvas with zooming and panning within the same note document
- Ability to create additional columns within a note document side by side, but it’s within the same document
- Ability to create custom emojis to use anywhere rich text can be written

- Real-time networking and collaboration with a Node.js server
- Connectors: ability to create other note content that is anchored positionally to a particular note part (a large table that appears off to the right of a section of text, outside the regular flow of the document, but its position is anchored to this section if the format ever changes)
- Ability to filter searches based on file type and properties about a file
- Ability to store data in lists and then dynamically create a table based on that data

- context tree? for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point

## finished
- copy/paste
    - paste images - [DONE] - 2/23/26
    - copy unformatted - [DONE!] - 2/23/26
    - paste unformatted - [DONE!] - 3/1/26
    - copy formatted - [DONE!] - 2/23/26 -- it isn't fully complete but done enough to be usable!

- undo/redo
    - core system - [DONE!] - 2/26/26 -- still needs some more tweaks here and there as time goes on but the core system is done
    - typing - [DONE!] - 2/26/26
    - format text - [DONE!] - 2/26/26
    - backspace/delete, by word - [DONE!] - 2/28/26
    - line above/below, enter, shift-enter - [DONE!] - 2/28/26
    - indent/de-indent - [DONE!] - 2/28/26
    - deleting blank lines, moving lines up - [DONE!] - 3/1/26
    - images - [DONE!] - 3/1/26

## rejected

# todo (backlog) -- week 8

- interface design like UMM 1.0 - *started 3/6/26*

- be able to select non text blocks
- influenced context menu for any block - *started 3/5/26*
- custom selection handling when selecting in tables

- toolbar

- undo/redo
    - global HAs
        - HAs that get pushed into the global list with a timestamp and when you undo or redo it checks if there are global ones more recent than the last most recent one in the current note's history and undoes/redoes that instead

- saving/opening (File System)    
    - open (remote)
    - save (remote)

- explorer operations
    - rename
    - create folder
    - move item
- tab bar for multiple notes open at same time
- to-do / checkable list block
- view regular files
    - video
    - audio
    - image
    - text file - *kinda done*

- multimedia widgets
    - audio block with timestamped notes
    - video block with timestamped notes
- templates/snippets for reusable structures
- emphasized text block/part that's copyable
- Inline Labels
    - (linked to parts or set of parts or a block potentially) -- colored indicator that's always shown in the left margin beside that block
- create list of tags globally or per folder

- be able to create tags on parts
- put tags on files/folders in explorer
- view a list of only parts/blocks that include that tag per file and also from anywhere in your workspace
    - (these have to be referenced blocks which aren't editable until you go to the note there, or it would have to in ram open the whole note doc to save that one maybe, hmm)

- create thread in popup off of a file/folder in explorer, part, or block
- chat with rich text messages in each doc
- ability to embed image as inline popup rather than taking up lots of space
- search within a specific file or everywhere

- Ability to embed a widget or part from one document in another, so it’s viewable in another place but stays up to date with the original
- Ability to create symbolic links within the folder and file structure or within note documents for quicker navigation
- Ability to draw on an infinite canvas with zooming and panning within the same note document
- Ability to create additional columns within a note document side by side, but it’s within the same document
- Ability to create custom emojis to use anywhere rich text can be written

- Real-time networking and collaboration with a Node.js server
- Connectors: ability to create other note content that is anchored positionally to a particular note part (a large table that appears off to the right of a section of text, outside the regular flow of the document, but its position is anchored to this section if the format ever changes)
- Ability to filter searches based on file type and properties about a file
- Ability to store data in lists and then dynamically create a table based on that data

## finished
undo/redo
    - tables - [DONE!] - 3/2/26

copy/paste
    - paste formatted - [DONE!] - 3/4/26 - enough for now (still needs to be tweaked for iframe security)
        - also still doesn't support images or tables

- context tree - [DONE!] - 3/4/26
    - for ui accessing the path tree of things you are in, like showing table settings when you are within a table at some point

- toggle block - [DONE!] - 3/7/26
    - mostly, still need some tweaks to make it better


## rejected

# todo (backlog) -- week 9

- link formatting

- explorer operations
    - rename
    - create folder
    - move item
    - delete

- toolbar

- be able to select non text blocks *started 3/20/26*
- influenced context menu for any block - *started 3/5/26*
- custom selection handling when selecting in tables

- undo/redo
    - global HAs
        - HAs that get pushed into the global list with a timestamp and when you undo or redo it checks if there are global ones more recent than the last most recent one in the current note's history and undoes/redoes that instead

- saving/opening (File System)    
    - open (remote)
    - save (remote)

- multimedia widgets
    - audio block with timestamped notes
    - video block with timestamped notes
- templates/snippets for reusable structures
- emphasized text block/part that's copyable
- Inline Labels
    - (linked to parts or set of parts or a block potentially) -- colored indicator that's always shown in the left margin beside that block
- create list of tags globally or per folder

- be able to create tags on parts
- put tags on files/folders in explorer
- view a list of only parts/blocks that include that tag per file and also from anywhere in your workspace
    - (these have to be referenced blocks which aren't editable until you go to the note there, or it would have to in ram open the whole note doc to save that one maybe, hmm)

- create thread in popup off of a file/folder in explorer, part, or block
- chat with rich text messages in each doc
- ability to embed image as inline popup rather than taking up lots of space
- search within a specific file or everywhere

- Ability to embed a widget or part from one document in another, so it’s viewable in another place but stays up to date with the original
- Ability to create symbolic links within the folder and file structure or within note documents for quicker navigation
- Ability to draw on an infinite canvas with zooming and panning within the same note document
- Ability to create additional columns within a note document side by side, but it’s within the same document

- Real-time networking and collaboration with a Node.js server
- Connectors: ability to create other note content that is anchored positionally to a particular note part (a large table that appears off to the right of a section of text, outside the regular flow of the document, but its position is anchored to this section if the format ever changes)
- Ability to filter searches based on file type and properties about a file
- Ability to store data in lists and then dynamically create a table based on that data

## finished
- Ability to create custom emojis to use anywhere rich text can be written - [DONE!] - 3/17/26
    - but, no menu for it yet
    - technically this has been done since the creation of TB_Icon2 but it has better support now and can use custom URLs now

view regular files
    - image - [DONE!] - 3/17/26
    - text file - [DONE!] - kinda done, it just uses the note editor to load them at the moment

- tab bar for multiple notes open at same time - [DONE!] - 3/18/26

- interface design like UMM 1.0 - [DONE!] - 3/20/26 - *started 3/6/26*
    - i mean it isn't truly the same design but i feel like it's safe to say this is essentially done now

- header blocks (H1 - H6) - [DONE!] - 3/21/26
- explorer path widget - [DONE!] - 3/21/26
- to-do / checkable list block - [DONE!] - 3/21/26 - *doesn't have great styling at the moment but works*
- numbered lists - [DONE!] - 3/21/26 - *good enough for now*
- view regular files
    - video - [DONE!] - 3/21/26
    - audio - [DONE!] - 3/21/26

- link text part - [DONE!] - 3/21/26 - *proper formatting by converting selection to link is not done yet*


## rejected

# todo (backlog) -- week 10

- saving/opening (File System)    
    - open (remote)
    - save (remote)

- explorer operations
    - rename
    - move item

- be able to select non text blocks *started 3/20/26*
- influenced context menu for any block - *started 3/5/26*
- custom selection handling when selecting in tables

- multimedia widgets
    - audio block with timestamped notes
    - video block with timestamped notes

- undo/redo
    - global HAs
        - HAs that get pushed into the global list with a timestamp and when you undo or redo it checks if there are global ones more recent than the last most recent one in the current note's history and undoes/redoes that instead

- templates/snippets for reusable structures
- emphasized text block/part that's copyable
- Inline Labels
    - (linked to parts or set of parts or a block potentially) -- colored indicator that's always shown in the left margin beside that block
- create list of tags globally or per folder

- be able to create tags on parts
- put tags on files/folders in explorer
- view a list of only parts/blocks that include that tag per file and also from anywhere in your workspace
    - (these have to be referenced blocks which aren't editable until you go to the note there, or it would have to in ram open the whole note doc to save that one maybe, hmm)

- create thread in popup off of a file/folder in explorer, part, or block
- chat with rich text messages in each doc
- ability to embed image as inline popup rather than taking up lots of space
- search within a specific file or everywhere

- Ability to embed a widget or part from one document in another, so it’s viewable in another place but stays up to date with the original
- Ability to create symbolic links within the folder and file structure or within note documents for quicker navigation
- Ability to draw on an infinite canvas with zooming and panning within the same note document
- Ability to create additional columns within a note document side by side, but it’s within the same document

- Real-time networking and collaboration with a Node.js server
- Connectors: ability to create other note content that is anchored positionally to a particular note part (a large table that appears off to the right of a section of text, outside the regular flow of the document, but its position is anchored to this section if the format ever changes)
- Ability to filter searches based on file type and properties about a file
- Ability to store data in lists and then dynamically create a table based on that data

## finished

- link formatting - [DONE!] - 3/22/26

- toolbar - [DONE!] - 3/22/26

- explorer operations
    - create folder - [DONE!] - 3/23/26
    - delete - [DONE!] - 3/23/26

- multimedia widgets
    - youtube video with timestamped notes - [DONE!] - 3/25/26

## rejected