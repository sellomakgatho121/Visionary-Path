import React, { useEffect, useMemo, useState, createContext, useContext } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, NotebookPen, Home, LayoutGrid } from 'lucide-react';

type Card = any;
type Spread = any;

type ReadingState = {
  spread: Spread | null;
  cards: Card[];
};

type AppCtx = {
  view: string;
  setView: (v: string) => void;
  journal: any[];
  setJournal: React.Dispatch<React.SetStateAction<any[]>>;
  saveReading: (notes: string, aiInsight?: string) => Promise<void>;
  viewCardDetails: (card: Card) => void;
  selectedCard: Card | null;
  startReading: (spreadKey: string) => void;
  readingState: ReadingState;
  cards: Card[];
  spreads: Spread[];
};

const AppContext = createContext<AppCtx | null>(null);
const useApp = () => useContext(AppContext)!;

export default function App() {
  const [view, setView] = useState('home');
  const [journal, setJournal] = useState<any[]>([]);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [readingState, setReadingState] = useState<ReadingState>({ spread: null, cards: [] });
  const [cards, setCards] = useState<Card[]>([]);
  const [spreads, setSpreads] = useState<Spread[]>([]);

  useEffect(() => {
    (async () => {
      const [cardsRes, spreadsRes, journalRes] = await Promise.all([
        fetch('/api/cards'),
        fetch('/api/spreads'),
        fetch('/api/journal'),
      ]);
      const [cardsJson, spreadsJson, journalJson] = await Promise.all([
        cardsRes.json(),
        spreadsRes.json(),
        journalRes.json(),
      ]);
      setCards(cardsJson);
      setSpreads(spreadsJson);
      setJournal(journalJson);
    })();
  }, []);

  const viewCardDetails = (card: Card) => {
    setSelectedCard(card);
    setView('cardDetail');
  };

  const startReading = (spreadKey: string) => {
    const spread = spreads.find((s: any) => s.key === spreadKey);
    if (!spread) return;
    const shuffled = [...cards].sort(() => 0.5 - Math.random());
    const drawnCards = shuffled.slice(0, (spread as any).positions);
    setReadingState({ spread: spread, cards: drawnCards });
    setView('reading');
  };

  const saveReading = async (notes: string, aiInsight?: string) => {
    if (!readingState.spread) return;
    const payload = {
      spreadName: (readingState.spread as any).name,
      cards: readingState.cards,
      notes,
      aiInsight: aiInsight || null,
    };
    const res = await fetch('/api/journal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const savedEntry = await res.json();
    setJournal((prev) => [savedEntry, ...prev]);
    setView('journal');
  };

  const ctx: AppCtx = useMemo(() => ({
    view,
    setView,
    journal,
    setJournal,
    saveReading,
    viewCardDetails,
    selectedCard,
    startReading,
    readingState,
    cards,
    spreads,
  }), [view, journal, selectedCard, readingState, cards, spreads]);

  return (
    <AppContext.Provider value={ctx}>
      <BackgroundFX />
      <AppContainer>
        <AppHeader />
        <main>
          <ViewSwitcher />
        </main>
      </AppContainer>
    </AppContext.Provider>
  );
}

const AppContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="bg-gray-900 text-gray-200 min-h-screen font-sans antialiased">
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
  </div>
);

const AppHeader: React.FC = () => {
  const { setView } = useApp();
  return (
    <header className="flex justify-between items-center mb-8 pb-4 border-b border-gray-700">
      <motion.h1
        whileHover={{ scale: 1.02 }}
        className="text-2xl sm:text-3xl font-bold text-white cursor-pointer flex items-center gap-2"
        onClick={() => setView('home')}
      >
        <Sparkles className="text-cyan-400" size={24} /> The Visionary's Path
      </motion.h1>
      <nav className="flex items-center gap-2 sm:gap-3">
        <NavBtn icon={<Home size={16} />} label="Home" onClick={() => setView('home')} />
        <NavBtn icon={<LayoutGrid size={16} />} label="Deck" onClick={() => setView('allCards')} />
        <NavBtn icon={<NotebookPen size={16} />} label="Journal" onClick={() => setView('journal')} />
      </nav>
    </header>
  );
};

function NavBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-gray-700/60 bg-gray-800/50 px-3 py-1.5 text-sm text-gray-300 hover:text-white hover:border-cyan-600/40 hover:bg-gray-800/80 transition-colors"
    >
      {icon}
      {label}
    </button>
  );
}

const HomeScreen: React.FC = () => {
  const { startReading, setView } = useApp();
  return (
    <div className="text-center">
      <h2 className="text-4xl font-light mb-2">Welcome, Visionary</h2>
      <p className="text-gray-400 mb-12 max-w-2xl mx-auto">
        This app is a companion to your journey of conscious evolution. Use these cards to connect with your inner wisdom and the universal patterns of creation.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
        <HomeCard
          title="Card of the Day"
          description="Draw a single card for daily guidance and reflection."
          onClick={() => startReading('cardOfTheDay')}
        />
        <HomeCard
          title="Begin a Reading"
          description="Choose a spread to explore a specific question or situation."
          onClick={() => document.getElementById('spread-selection')?.scrollIntoView({ behavior: 'smooth' })}
        />
        <HomeCard
          title="Explore the Deck"
          description="Browse all 64 cards to learn their meanings and symbolism."
          onClick={() => setView('allCards')}
        />
      </div>
      <SpreadSelection />
    </div>
  );
};

const HomeCard: React.FC<{ title: string; description: string; onClick: () => void }> = ({ title, description, onClick }) => (
  <motion.div
    onClick={onClick}
    whileHover={{ y: -4 }}
    whileTap={{ scale: 0.98 }}
    className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur rounded-xl p-6 cursor-pointer hover:shadow-[0_0_0_1px_rgba(34,211,238,0.25)] shadow-lg transition-all"
  >
    <h3 className="text-xl font-semibold text-cyan-400 mb-2">{title}</h3>
    <p className="text-gray-400">{description}</p>
  </motion.div>
);

const SpreadSelection: React.FC = () => {
  const { startReading } = useApp();
  return (
    <div id="spread-selection" className="mt-20 pt-10 border-t border-gray-800">
      <h2 className="text-3xl font-light mb-8 text-center">Choose a Spread</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
        <button onClick={() => startReading('synergy')} className="p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors">
          Synergy Spread
        </button>
        <button onClick={() => startReading('earthInBalance')} className="p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors">
          Earth in Balance
        </button>
        <button onClick={() => startReading('consciousChoice')} className="p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors">
          Conscious Choice
        </button>
      </div>
    </div>
  );
};

const AllCardsScreen: React.FC = () => {
  const { viewCardDetails, cards } = useApp();
  return (
    <div>
      <h2 className="text-3xl font-light mb-8 text-center">Explore the Deck</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {cards.map((card: any) => (
          <motion.div key={card.id} onClick={() => viewCardDetails(card)} className="cursor-pointer group" whileHover={{ scale: 1.02 }}>
            <img
              src={card.image}
              alt={card.title}
              className="rounded-lg w-full h-auto transition-transform transform group-hover:scale-105 shadow-lg"
            />
            <p className="text-center mt-2 text-sm text-gray-400 group-hover:text-white">{card.title}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const CardDetailScreen: React.FC = () => {
  const { selectedCard, setView } = useApp();
  if (!selectedCard) return null;
  return (
    <div>
      <button
        onClick={() => setView('allCards')}
        className="mb-6 bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
      >
        &larr; Back to Deck
      </button>
      <div className="flex flex-col md:flex-row gap-8 items-start">
        <div className="w-full md:w-1/3">
          <img src={(selectedCard as any).image} alt={(selectedCard as any).title} className="rounded-xl shadow-2xl w-full h-auto" />
        </div>
        <div className="w-full md:w-2/3">
          <h2 className="text-4xl font-bold text-cyan-400">{(selectedCard as any).title}</h2>
          <p className="text-lg text-gray-400 italic mb-6">{(selectedCard as any).keywords}</p>

          <h3 className="text-2xl font-semibold mt-6 mb-2 border-b border-gray-700 pb-2">Wisdom (Upright)</h3>
          <p className="text-gray-300 leading-relaxed">{(selectedCard as any).upright}</p>

          <h3 className="text-2xl font-semibold mt-6 mb-2 border-b border-gray-700 pb-2">Challenger</h3>
          <p className="text-gray-300 leading-relaxed">{(selectedCard as any).challenger}</p>
        </div>
      </div>
    </div>
  );
};

const ReadingScreen: React.FC = () => {
  const { readingState, setView, saveReading } = useApp();
  const [notes, setNotes] = useState('');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [activeCard, setActiveCard] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState('');

  useEffect(() => {
    if (readingState.cards && readingState.cards.length > 0) {
      setActiveCard(readingState.cards[0]);
    }
  }, [readingState.cards]);

  if (!readingState.spread) return null;

  const generateInsight = async () => {
    setAiLoading(true);
    try {
      const res = await fetch('/api/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spreadName: (readingState.spread as any).name,
          cards: readingState.cards,
          notes,
        }),
      });
      const json = await res.json();
      setAiInsight(json.insight || '');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    await saveReading(notes, aiInsight);
  };

  const gridColsClass =
    readingState.cards.length === 1
      ? 'grid-cols-1'
      : readingState.cards.length === 2
      ? 'grid-cols-2'
      : readingState.cards.length === 3
      ? 'grid-cols-3'
      : 'grid-cols-4';

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-light">{(readingState.spread as any).name}</h2>
        <div>
          <button onClick={() => setView('home')} className="mr-2 bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors">
            New Reading
          </button>
          <button onClick={() => setShowSaveModal(true)} className="bg-cyan-600 px-4 py-2 rounded-lg hover:bg-cyan-500 transition-colors">
            Save to Journal
          </button>
        </div>
      </div>

      <div className="hidden md:flex flex-row gap-8">
        <div className="w-2/3">
          <p className="text-gray-400 mb-4">Tap a card to view its meaning.</p>
          <div className={`grid gap-4 ${gridColsClass}`}>
            {readingState.cards.map((card: any) => (
              <div key={card.id} onClick={() => setActiveCard(card)} className="cursor-pointer">
                <img
                  src={card.image}
                  alt={card.title}
                  className={`rounded-lg transition-all ${activeCard && activeCard.id === card.id ? 'ring-4 ring-cyan-400' : 'opacity-70 hover:opacity-100'}`}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="w-1/3 bg-gray-800 p-4 rounded-lg">
          {activeCard && (
            <>
              <h3 className="text-xl font-bold text-cyan-400">{activeCard.title}</h3>
              <p className="text-md text-gray-400 italic mb-4">{activeCard.keywords}</p>
              <h4 className="font-semibold mt-4">Wisdom</h4>
              <p className="text-sm text-gray-300 mb-4">{activeCard.upright}</p>
              <h4 className="font-semibold">Challenger</h4>
              <p className="text-sm text-gray-300">{activeCard.challenger}</p>
              <div className="mt-6 pt-4 border-t border-gray-700">
                <button onClick={generateInsight} className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 px-4 py-2 rounded-lg hover:from-cyan-500 hover:to-blue-500 transition-colors">
                  {aiLoading ? 'Generating insight…' : 'Generate AI Insight'}
                </button>
                {aiInsight && (
                  <div className="mt-4 text-sm text-gray-300 whitespace-pre-wrap">{aiInsight}</div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="md:hidden">
        {readingState.cards.map((card: any) => (
          <div key={card.id} className="mb-8 p-4 bg-gray-800 rounded-lg">
            <img src={card.image} alt={card.title} className="rounded-lg w-full mb-4" />
            <h3 className="text-xl font-bold text-cyan-400">{card.title}</h3>
            <p className="text-md text-gray-400 italic mb-4">{card.keywords}</p>
            <h4 className="font-semibold mt-4">Wisdom</h4>
            <p className="text-sm text-gray-300 mb-4">{card.upright}</p>
            <h4 className="font-semibold">Challenger</h4>
            <p className="text-sm text-gray-300">{card.challenger}</p>
          </div>
        ))}
      </div>

      {showSaveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 p-8 rounded-lg max-w-lg w-full">
            <h3 className="text-2xl mb-4">Save Your Reading</h3>
            <p className="text-gray-400 mb-4">Add some notes or reflections about this reading to save in your journal.</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-40 bg-gray-900 p-2 rounded-lg text-white"
              placeholder="My thoughts on this reading..."
            ></textarea>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setShowSaveModal(false)} className="mr-2 bg-gray-600 px-4 py-2 rounded-lg hover:bg-gray-500">
                Cancel
              </button>
              <button onClick={handleSave} className="bg-cyan-600 px-4 py-2 rounded-lg hover:bg-cyan-500">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const JournalScreen: React.FC = () => {
  const { journal, viewCardDetails } = useApp();
  return (
    <div>
      <h2 className="text-3xl font-light mb-8 text-center">My Journal</h2>
      {journal.length === 0 ? (
        <p className="text-center text-gray-400">You have no saved readings. Complete a reading and save it to your journal.</p>
      ) : (
        <div className="space-y-8">
          {journal.map((entry: any, index: number) => (
            <div key={index} className="bg-gray-800 p-6 rounded-lg">
              <h3 className="text-xl font-semibold text-cyan-400">{entry.spreadName}</h3>
              <p className="text-sm text-gray-500 mb-4">
                {new Date(entry.date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
              <div className="flex flex-wrap gap-4 my-4">
                {entry.cards.map((card: any) => (
                  <div key={card.id} onClick={() => viewCardDetails(card)} className="cursor-pointer text-center group">
                    <img
                      src={card.image}
                      alt={card.title}
                      className="w-24 h-auto rounded-md shadow-md group-hover:ring-2 ring-cyan-500 transition-all"
                    />
                    <p className="text-xs mt-1 text-gray-400">{card.title}</p>
                  </div>
                ))}
              </div>
              {entry.notes && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <h4 className="font-semibold mb-2">My Reflections:</h4>
                  <p className="text-gray-300 whitespace-pre-wrap">{entry.notes}</p>
                </div>
              )}
              {entry.aiInsight && (
                <div className="mt-4 pt-4 border-t border-gray-700">
                  <h4 className="font-semibold mb-2 text-cyan-400">AI Insight:</h4>
                  <p className="text-gray-300 whitespace-pre-wrap">{entry.aiInsight}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const ViewSwitcher: React.FC = () => {
  const { view } = useApp();
  switch (view) {
    case 'allCards':
      return <AllCardsScreen />;
    case 'cardDetail':
      return <CardDetailScreen />;
    case 'reading':
      return <ReadingScreen />;
    case 'journal':
      return <JournalScreen />;
    case 'home':
    default:
      return <HomeScreen />;
  }
};

function BackgroundFX() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(0,229,255,0.12)_0%,rgba(0,0,0,0)_60%)]" />
      <div
        className="absolute inset-0 opacity-40 mix-blend-screen"
        style={{ backgroundImage: 'url(https://grainy-gradients.vercel.app/noise.svg)' }}
      />
    </div>
  );
}
