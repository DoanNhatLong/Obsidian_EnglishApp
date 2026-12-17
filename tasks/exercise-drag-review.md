1. **FAIL**  
`const handleDragLeave = () => { setIsOver(false); };` (SentenceCard.tsx)  
*Reasoning:* When dragging over child elements (like the blank button inside the `li`), `dragleave` fires on the parent `li` every time the pointer moves from the background onto
