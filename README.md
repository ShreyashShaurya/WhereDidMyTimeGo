# Where Did My Time Go?

A visual time audit application to track and analyze how you spend your time.

## Features

- 📊 24-hour interactive timeline with drag-and-drop blocks
- 🎨 Dark & light theme
- 📈 Real-time pie charts and weekly overview
- ✨ Custom activities - create your own
- 💾 Auto-save to browser (no accounts needed)
- 🖨️ Print/PDF export
- 📱 Responsive design (mobile, tablet, desktop)
- 📅 Daily/Weekly toggle buttons
- 📊 Weekly summary (totals per activity for the week)
- 🔍 Day explorer (click day → see activities)
- 📄 Weekly data in PDF export
- 💾 Data persists (automatically saved)

## Quick Start

```bash
npm install
npm start
```

Opens at `http://localhost:3000`

## How to Use

1. **Add Activity** - Click any activity button to create a time block
2. **Adjust Time** - Drag blocks up/down to move them
3. **Change Duration** - Use +/− buttons (15-min increments)
4. **Delete** - Click ✕ to remove
5. **Create Custom** - Add your own activities anytime
6. **Daily/Weekly Toggle** - Click buttons in header to switch views
7. **Weekly Summary** - See total hours per activity across entire week
8. **Day Explorer** - In weekly view, select any day to see breakdown
9. **Export** - Print or save timeline as PDF (includes daily + weekly reports)

## Tech Stack

- React 18
- Recharts (charts)
- Lucide React (icons)
- Tailwind CSS (styling)

## Data

All data is stored locally in your browser using LocalStorage. No servers, no tracking, no accounts needed.

---

Start tracking your time! ⏰
