import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import MainContent from '../components/MainContent';
import Mannequin3D from '../components/Mannequin3D';
import api from '../utils/api';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { 
  Trash2, 
  Save, 
  RotateCcw,
  ChevronDown,
  Edit2,
  Loader2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { useLocation } from 'react-router-dom';

// Draggable Item Card - Smaller & Compact
const DraggableItemCard = ({ item }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.id,
    data: { item }
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        opacity: isDragging ? 0.5 : 1,
        cursor: 'grab'
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      data-testid={`draggable-item-${item.id}`}
      className="glass-card-hover p-2 cursor-grab active:cursor-grabbing"
    >
      <div className="aspect-[3/4] bg-black/20 rounded overflow-hidden mb-1">
        <img
          src={`${process.env.REACT_APP_BACKEND_URL}${item.thumbnailUrl}`}
          alt={item.name}
          className="w-full h-full object-cover"
        />
      </div>
      <p className="text-xs font-semibold truncate">{item.name}</p>
    </div>
  );
};

// Drop Zone Component
const DropZoneArea = ({ category, isOver }) => {
  return (
    <div
      data-testid={`drop-zone-${category}`}
      className={`absolute inset-0 border-2 border-dashed rounded-lg transition-all pointer-events-none ${
        isOver
          ? 'border-purple-500 bg-purple-500/20 shadow-[0_0_30px_rgba(147,51,234,0.4)]'
          : 'border-purple-500/30 bg-purple-500/5'
      }`}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <p className="text-sm text-white/60">
          Drop {category} item here
        </p>
      </div>
    </div>
  );
};

const OutfitComposer = () => {
  const location = useLocation();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [upperItems, setUpperItems] = useState([]);
  const [lowerItems, setLowerItems] = useState([]);
  const [currentUpper, setCurrentUpper] = useState(null);
  const [currentLower, setCurrentLower] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [outfitSearchQuery, setOutfitSearchQuery] = useState('');
  const [upperSearchQuery, setUpperSearchQuery] = useState('');
  const [lowerSearchQuery, setLowerSearchQuery] = useState('');
  const [showUpperFilter, setShowUpperFilter] = useState(true);
  const [showLowerFilter, setShowLowerFilter] = useState(true);

  const mannequinPath = user?.preferences?.modelPath || '/models/Male_Base_Model.glb';

  useEffect(() => {
    fetchData();
  }, []);

  // Handle pre-loaded outfit from notification
  useEffect(() => {
    if (location.state?.preloadOutfitId && outfits.length > 0 && items.length > 0) {
      const outfit = outfits.find(o => o.id === location.state.preloadOutfitId);
      if (outfit) {
        loadOutfit(outfit);
        toast.success(`Loaded outfit: ${outfit.name}`);
        // Clear the state to prevent reloading on subsequent renders
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state, outfits, items]);

  const fetchData = async () => {
    try {
      const [itemsData, outfitsData] = await Promise.all([
        api.getClothingItems(),
        api.getOutfits()
      ]);
      setItems(itemsData);
      setUpperItems(itemsData.filter(i => i.category === 'upper'));
      setLowerItems(itemsData.filter(i => i.category === 'lower'));
      setOutfits(outfitsData);
    } catch (error) {
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const saveToHistory = (upper, lower) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ upper, lower });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const undo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      const prev = history[historyIndex - 1];
      setCurrentUpper(prev.upper);
      setCurrentLower(prev.lower);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (!over) return;

    const item = active.data.current?.item;
    if (!item) return;

    // Determine if dropped in the 3D preview area
    if (over.id === 'mannequin-drop-zone') {
      if (item.category === 'upper') {
        setCurrentUpper(item);
        saveToHistory(item, currentLower);
        toast.success(`${item.name} attached to mannequin`);
      } else if (item.category === 'lower') {
        setCurrentLower(item);
        saveToHistory(currentUpper, item);
        toast.success(`${item.name} attached to mannequin`);
      }
    }
  };

  const clearUpper = () => {
    saveToHistory(null, currentLower);
    setCurrentUpper(null);
    toast.info('Upper item removed');
  };

  const clearLower = () => {
    saveToHistory(currentUpper, null);
    setCurrentLower(null);
    toast.info('Lower item removed');
  };

  const clearAll = () => {
    saveToHistory(null, null);
    setCurrentUpper(null);
    setCurrentLower(null);
    toast.info('All items removed');
  };

  const handleSaveOutfit = async (e) => {
    e.preventDefault();
    
    if (!currentUpper && !currentLower) {
      toast.error('Please add at least one item to save outfit');
      return;
    }

    const formData = {
      name: e.target.outfitName.value,
      occasion: e.target.occasion.value || null,
      upper_item_id: currentUpper?.id || null,
      lower_item_id: currentLower?.id || null
    };

    try {
      await api.createOutfit(formData);
      toast.success('Outfit saved successfully!');
      setSaveModalOpen(false);
      fetchData();
      e.target.reset();
    } catch (error) {
      toast.error('Failed to save outfit');
    }
  };

  const loadOutfit = async (outfitId) => {
    try {
      const data = await api.getOutfit(outfitId);
      setCurrentUpper(data.upper_item || null);
      setCurrentLower(data.lower_item || null);
      saveToHistory(data.upper_item || null, data.lower_item || null);
      toast.success('Outfit loaded!');
    } catch (error) {
      toast.error('Failed to load outfit');
    }
  };

  // Filter items based on search query
  const filteredOutfits = outfits.filter(outfit => {
    const matchesSearch = 
      outfitSearchQuery === '' ||
      outfit.name.toLowerCase().includes(outfitSearchQuery.toLowerCase()) ||
      (outfit.occasion && outfit.occasion.toLowerCase().includes(outfitSearchQuery.toLowerCase()));
    return matchesSearch;
  });

  const filteredUpperItems = upperItems.filter(item =>
    upperSearchQuery === '' ||
    item.name.toLowerCase().includes(upperSearchQuery.toLowerCase()) ||
    item.color?.toLowerCase().includes(upperSearchQuery.toLowerCase()) ||
    item.brand?.toLowerCase().includes(upperSearchQuery.toLowerCase()) ||
    item.style?.toLowerCase().includes(upperSearchQuery.toLowerCase()) ||
    item.occasion?.toLowerCase().includes(upperSearchQuery.toLowerCase())
  );

  const filteredLowerItems = lowerItems.filter(item =>
    lowerSearchQuery === '' ||
    item.name.toLowerCase().includes(lowerSearchQuery.toLowerCase()) ||
    item.color?.toLowerCase().includes(lowerSearchQuery.toLowerCase()) ||
    item.brand?.toLowerCase().includes(lowerSearchQuery.toLowerCase()) ||
    item.style?.toLowerCase().includes(lowerSearchQuery.toLowerCase()) ||
    item.occasion?.toLowerCase().includes(lowerSearchQuery.toLowerCase())
  );

  const deleteOutfit = async (outfitId) => {
    if (!window.confirm('Delete this outfit?')) return;
    
    try {
      await api.deleteOutfit(outfitId);
      toast.success('Outfit deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete outfit');
    }
  };

  const MannequinDropZone = () => {
    const { setNodeRef, isOver } = useDroppable({
      id: 'mannequin-drop-zone'
    });

    return (
      <div ref={setNodeRef} className="relative w-full h-full">
        <Mannequin3D
          mannequinPath={mannequinPath}
          upperItemPath={currentUpper ? `${process.env.REACT_APP_BACKEND_URL}${currentUpper.modelUrl}` : null}
          lowerItemPath={currentLower ? `${process.env.REACT_APP_BACKEND_URL}${currentLower.modelUrl}` : null}
          autoRotate={autoRotate}
          showGrid={true}
        />
        {isOver && <DropZoneArea category="any" isOver={true} />}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="min-h-screen flex" data-testid="outfit-composer-page">
        <Sidebar />
        
        <MainContent className="p-4">
          <div className="h-[calc(100vh-2rem)] space-y-3">
            {/* Header - Compact */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                  Outfit Composer
                </h1>
                <p className="text-white/60 text-xs mt-0.5">{currentUpper ? '1' : '0'} upper + {currentLower ? '1' : '0'} lower</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSaveModalOpen(true)}
                  disabled={!currentUpper && !currentLower}
                  data-testid="save-outfit-btn"
                  className="gradient-button px-4 py-2 text-sm flex items-center gap-2 disabled:opacity-50"
                >
                  <Save size={16} />
                  Save Outfit
                </button>
              </div>
            </div>

            {/* Main Layout - 3 Columns (Bigger Center) */}
            <div className="grid grid-cols-12 gap-3 h-[calc(100%-4rem)]">
              {/* Left: Saved Outfits */}
              <div className="col-span-2 glass-card p-3 flex flex-col overflow-hidden">
                <h2 className="text-sm font-bold mb-2">Saved Outfits</h2>
                <input
                  type="text"
                  placeholder="Search outfits..."
                  value={outfitSearchQuery}
                  onChange={(e) => setOutfitSearchQuery(e.target.value)}
                  className="glass-input text-xs w-full py-2 mb-3"
                  data-testid="outfit-search-input"
                />
                <div className="flex-1 overflow-y-auto">
                  {filteredOutfits.length === 0 ? (
                    <p className="text-xs text-white/60">No saved outfits</p>
                  ) : (
                    <div className="space-y-2">
                      {filteredOutfits.map(outfit => (
                      <div key={outfit.id} data-testid={`saved-outfit-${outfit.id}`} className="glass-card-hover p-2">
                        <div className="flex items-start justify-between mb-1.5">
                          <div className="flex-1">
                            <h3 className="font-medium text-xs truncate">{outfit.name}</h3>
                            {outfit.occasion && (
                              <p className="text-[10px] text-white/60 truncate">{outfit.occasion}</p>
                            )}
                          </div>
                          <button
                            onClick={() => deleteOutfit(outfit.id)}
                            data-testid={`delete-outfit-${outfit.id}`}
                            className="text-red-400 hover:text-red-300"
                          >
                            <Trash2 size={10} />
                          </button>
                        </div>
                        <button
                          onClick={() => loadOutfit(outfit.id)}
                          data-testid={`load-outfit-${outfit.id}`}
                          className="gradient-button w-full py-1 text-[10px]"
                        >
                          Load
                        </button>
                      </div>
                    ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Center: 3D Preview - BIGGER */}
              <div className="col-span-8 glass-card p-4 flex flex-col">
                <div className="flex-1 rounded-lg overflow-hidden bg-black/20">
                  <MannequinDropZone />
                </div>

                {/* Controls - Auto Rotate + Remove Buttons */}
                <div className="mt-3 flex items-center gap-3">
                  <label className="flex items-center gap-2 text-sm cursor-pointer glass-input px-3 py-2">
                    <input
                      type="checkbox"
                      checked={autoRotate}
                      onChange={(e) => setAutoRotate(e.target.checked)}
                      data-testid="auto-rotate-checkbox"
                      className="w-4 h-4 accent-purple-500"
                    />
                    <span className="text-white">Auto Rotate</span>
                  </label>
                  <button
                    onClick={() => setCurrentUpper(null)}
                    disabled={!currentUpper}
                    data-testid="remove-upper-btn"
                    className="flex items-center gap-2 glass-input px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    <Trash2 size={16} className="text-red-400" />
                    <span className="text-sm text-white">Remove Upper</span>
                  </button>
                  <button
                    onClick={() => setCurrentLower(null)}
                    disabled={!currentLower}
                    data-testid="remove-lower-btn"
                    className="flex items-center gap-2 glass-input px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/10 transition-colors"
                  >
                    <Trash2 size={16} className="text-red-400" />
                    <span className="text-sm text-white">Remove Lower</span>
                  </button>
                </div>
              </div>

              {/* Right: Categorized Items - Horizontal Carousel */}
              <div className="col-span-2 glass-card p-4 flex flex-col">
                <h2 className="text-base font-bold mb-3">My Wardrobe</h2>

                {/* Category Filter */}
                <div className="flex gap-4 mb-4">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showUpperFilter}
                      onChange={(e) => setShowUpperFilter(e.target.checked)}
                      className="w-4 h-4 accent-purple-500"
                    />
                    <span>Upper</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showLowerFilter}
                      onChange={(e) => setShowLowerFilter(e.target.checked)}
                      className="w-4 h-4 accent-purple-500"
                    />
                    <span>Lower</span>
                  </label>
                </div>
                
                {/* Items Carousel with Separate Carousels - Horizontal Scroll */}
                <div className="flex-1 overflow-y-auto space-y-5">
                  {/* Upper Items Carousel */}
                  {showUpperFilter && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold px-3 py-2 bg-gradient-to-r from-purple-600/60 to-blue-600/60 backdrop-blur-sm rounded flex-1">
                          Upper Items ({filteredUpperItems.length})
                        </h3>
                      </div>
                      <input
                        type="text"
                        placeholder="Search upper items..."
                        value={upperSearchQuery}
                        onChange={(e) => setUpperSearchQuery(e.target.value)}
                        className="glass-input text-sm w-full py-2"
                      />
                      {filteredUpperItems.length > 0 ? (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              const el = document.getElementById('upper-carousel');
                              if (el) el.scrollBy({ left: -300, behavior: 'smooth' });
                            }}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                            aria-label="Scroll left"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <div
                            id="upper-carousel"
                            className="flex gap-2 overflow-x-auto pb-2 pl-6 pr-6"
                            style={{ scrollbarWidth: 'thin' }}
                          >
                            {filteredUpperItems.map(item => (
                              <div key={item.id} className="flex-shrink-0 w-32">
                                <DraggableItemCard item={item} />
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const el = document.getElementById('upper-carousel');
                              if (el) el.scrollBy({ left: 300, behavior: 'smooth' });
                            }}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                            aria-label="Scroll right"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm text-white/50 px-2">No upper items found</p>
                      )}
                    </div>
                  )}

                  {/* Lower Items Carousel */}
                  {showLowerFilter && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold px-3 py-2 bg-gradient-to-r from-blue-600/60 to-cyan-600/60 backdrop-blur-sm rounded flex-1">
                          Lower Items ({filteredLowerItems.length})
                        </h3>
                      </div>
                      <input
                        type="text"
                        placeholder="Search lower items..."
                        value={lowerSearchQuery}
                        onChange={(e) => setLowerSearchQuery(e.target.value)}
                        className="glass-input text-sm w-full py-2"
                      />
                      {filteredLowerItems.length > 0 ? (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => {
                              const el = document.getElementById('lower-carousel');
                              if (el) el.scrollBy({ left: -300, behavior: 'smooth' });
                            }}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                            aria-label="Scroll left"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <div
                            id="lower-carousel"
                            className="flex gap-2 overflow-x-auto pb-2 pl-6 pr-6"
                            style={{ scrollbarWidth: 'thin' }}
                          >
                            {filteredLowerItems.map(item => (
                              <div key={item.id} className="flex-shrink-0 w-32">
                                <DraggableItemCard item={item} />
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const el = document.getElementById('lower-carousel');
                              if (el) el.scrollBy({ left: 300, behavior: 'smooth' });
                            }}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 bg-white/10 rounded-full hover:bg-white/20"
                            aria-label="Scroll right"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      ) : (
                        <p className="text-sm text-white/50 px-2">No lower items found</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </MainContent>

        {/* Save Outfit Modal */}
        <Dialog open={saveModalOpen} onOpenChange={setSaveModalOpen}>
          <DialogContent className="glass-card border-white/20">
            <DialogHeader>
              <DialogTitle className="text-lg">Save Outfit</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSaveOutfit} className="space-y-3" data-testid="save-outfit-form">
              <div>
                <Label>Outfit Name</Label>
                <input
                  type="text"
                  name="outfitName"
                  required
                  data-testid="save-outfit-name-input"
                  className="glass-input"
                  placeholder="e.g., Summer Casual"
                />
              </div>

              <div>
                <Label>Occasion (Optional)</Label>
                <input
                  type="text"
                  name="occasion"
                  data-testid="save-outfit-occasion-input"
                  className="glass-input"
                  placeholder="e.g., Work, Party"
                />
              </div>

              <div className="text-sm text-white/60">
                {currentUpper && <p>Upper: {currentUpper.name}</p>}
                {currentLower && <p>Lower: {currentLower.name}</p>}
              </div>

              <div className="flex gap-2">
                <button type="submit" data-testid="save-outfit-submit-btn" className="gradient-button flex-1">
                  Save Outfit
                </button>
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(false)}
                  className="glass-input px-6"
                >
                  Cancel
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DndContext>
  );
};

export default OutfitComposer;
