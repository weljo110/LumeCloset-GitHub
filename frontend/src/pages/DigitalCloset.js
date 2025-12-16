import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '../components/Sidebar';
import MainContent from '../components/MainContent';
import api from '../utils/api';
import { toast } from 'sonner';
import { 
  Upload, 
  Search, 
  Filter,
  Edit2,
  Trash2,
  Plus,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Checkbox } from '../components/ui/checkbox';

const DigitalCloset = () => {
  const [items, setItems] = useState([]);
  const [filteredItems, setFilteredItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadTab, setUploadTab] = useState('local'); // 'local' or 'library'
  const [libraryItems, setLibraryItems] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryUploadModalOpen, setLibraryUploadModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    category: [],
    color: [],
    season: [],
    style: [],
    occasion: [],
    brand: []
  });
  const [sortBy, setSortBy] = useState('date_newest');
  const backendBase = process.env.REACT_APP_BACKEND_URL || '';

  const toBackendUrl = (path) => {
    if (!path) return path;
    // If it's already absolute (http), return as-is
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    // If it starts with /api, prefix with backend base
    if (path.startsWith('/api')) return `${backendBase}${path}`;
    return path;
  };

  // Carousel refs for library sections
  const upperCarouselRef = useRef(null);
  const lowerCarouselRef = useRef(null);

  const scrollCarousel = (ref, direction = 'right', amount = 400) => {
    const el = ref?.current;
    if (!el) return;
    const delta = direction === 'left' ? -amount : amount;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [items, searchQuery, filters, sortBy]);

  useEffect(() => {
    if (uploadModalOpen && uploadTab === 'library' && libraryItems.length === 0) {
      fetchLibraryItems();
    }
  }, [uploadModalOpen, uploadTab]);

  const fetchItems = async () => {
    try {
      const data = await api.getClothingItems();
      setItems(data);
    } catch (error) {
      toast.error('Failed to fetch clothing items');
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndSort = () => {
    let result = [...items];

    // Search
    if (searchQuery) {
      result = result.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.style?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.occasion?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.custom_tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Filters
    if (filters.category.length > 0) {
      result = result.filter(item => filters.category.includes(item.category));
    }
    if (filters.color.length > 0) {
      result = result.filter(item => filters.color.includes(item.color));
    }
    if (filters.season.length > 0) {
      result = result.filter(item => filters.season.includes(item.season));
    }
    if (filters.style.length > 0) {
      result = result.filter(item => item.style && filters.style.includes(item.style));
    }
    if (filters.occasion.length > 0) {
      result = result.filter(item => item.occasion && filters.occasion.includes(item.occasion));
    }
    if (filters.brand.length > 0) {
      result = result.filter(item => item.brand && filters.brand.includes(item.brand));
    }

    // Sort
    switch (sortBy) {
      case 'date_newest':
        result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        break;
      case 'date_oldest':
        result.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        break;
      case 'name_az':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name_za':
        result.sort((a, b) => b.name.localeCompare(a.name));
        break;
      default:
        break;
    }

    setFilteredItems(result);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      const result = await api.uploadClothing(formData);
      if (result) {
        toast.success('Item uploaded successfully!');
        setUploadModalOpen(false);
        fetchItems();
        e.target.reset();
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.detail || 'Upload failed');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    const updates = {
      name: e.target.name.value,
      style: e.target.style.value,
      occasion: e.target.occasion.value,
      color: e.target.color.value,
      brand: e.target.brand.value,
      season: e.target.season.value,
      custom_tags: e.target.custom_tags.value.split(',').map(t => t.trim()).filter(Boolean)
    };

    try {
      await api.updateClothingItem(selectedItem.id, updates);
      toast.success('Item updated successfully!');
      setEditModalOpen(false);
      fetchItems();
    } catch (error) {
      toast.error('Failed to update item');
    }
  };

  const handleDelete = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;

    try {
      await api.deleteClothingItem(itemId);
      toast.success('Item deleted successfully!');
      fetchItems();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete item');
    }
  };

  const fetchLibraryItems = async () => {
    setLibraryLoading(true);
    try {
      const data = await api.getLibraryItems();
      setLibraryItems(data);
    } catch (error) {
      toast.error('Failed to fetch library items');
    } finally {
      setLibraryLoading(false);
    }
  };

  const handleAddFromLibrary = async (libraryItemId) => {
    try {
      await api.addLibraryItemToCloset(libraryItemId);
      toast.success('Item added to your closet!');
      fetchItems();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add item');
    }
  };

  const handleLibraryUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Validate files
    const glbFile = formData.get('glb_file');
    const thumbnail = formData.get('thumbnail');
    
    if (!glbFile || !thumbnail) {
      toast.error('Both GLB file and thumbnail are required');
      return;
    }

    try {
      await api.uploadToLibrary(formData);
      toast.success('Item uploaded to library successfully!');
      setLibraryUploadModalOpen(false);
      fetchLibraryItems(); // Refresh library items
      e.target.reset();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload to library');
    }
  };

  const toggleFilter = (category, value) => {
    setFilters(prev => ({
      ...prev,
      [category]: prev[category].includes(value)
        ? prev[category].filter(v => v !== value)
        : [...prev[category], value]
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" data-testid="digital-closet-page">
      <Sidebar />
      
      <MainContent className="p-6">
        <div className="max-w-7xl mx-auto space-y-4 fade-in">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                Digital Closet
              </h1>
              <p className="text-white/60 text-sm mt-1">{filteredItems.length} items</p>
            </div>
            <button
              onClick={() => setUploadModalOpen(true)}
              data-testid="closet-upload-btn"
              className="gradient-button flex items-center gap-2 px-4 py-2 text-sm"
            >
              <Plus size={16} />
              Upload
            </button>
          </div>

          {/* Search and Filters - Compact */}
          <div className="glass-card p-4 space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
                <input
                  type="text"
                  data-testid="closet-search-input"
                  placeholder="Search items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="glass-input pl-9 py-2 text-sm"
                />
              </div>

              {/* Sort */}
              <div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  data-testid="closet-sort-select"
                  className="glass-input py-2 text-sm"
                >
                  <option value="date_newest">Newest First</option>
                  <option value="date_oldest">Oldest First</option>
                  <option value="name_az">A-Z</option>
                  <option value="name_za">Z-A</option>
                </select>
              </div>
            </div>

            {/* Filter Checkboxes - Compact */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 pt-3 border-t border-white/10">
              {/* Category Filter */}
              <div>
                <p className="text-xs font-medium mb-1.5 text-white/70">Category</p>
                <div className="space-y-1">
                  {['upper', 'lower'].map(cat => (
                    <label key={cat} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid={`filter-category-${cat}`}
                        checked={filters.category.includes(cat)}
                        onChange={() => toggleFilter('category', cat)}
                        className="w-3 h-3 accent-purple-500"
                      />
                      <span className="text-xs capitalize">{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Style Filter */}
              <div>
                <p className="text-xs font-medium mb-1.5 text-white/70">Style</p>
                <div className="space-y-1 max-h-20 overflow-y-auto">
                  {[...new Set(items.map(i => i.style).filter(Boolean))].map(style => (
                    <label key={style} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid={`filter-style-${style}`}
                        checked={filters.style.includes(style)}
                        onChange={() => toggleFilter('style', style)}
                        className="w-3 h-3 accent-purple-500"
                      />
                      <span className="text-xs">{style}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Occasion Filter */}
              <div>
                <p className="text-xs font-medium mb-1.5 text-white/70">Occasion</p>
                <div className="space-y-1 max-h-20 overflow-y-auto">
                  {[...new Set(items.map(i => i.occasion).filter(Boolean))].map(occasion => (
                    <label key={occasion} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid={`filter-occasion-${occasion}`}
                        checked={filters.occasion.includes(occasion)}
                        onChange={() => toggleFilter('occasion', occasion)}
                        className="w-3 h-3 accent-purple-500"
                      />
                      <span className="text-xs">{occasion}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Brand Filter */}
              <div>
                <p className="text-xs font-medium mb-1.5 text-white/70">Brand</p>
                <div className="space-y-1 max-h-20 overflow-y-auto">
                  {[...new Set(items.map(i => i.brand).filter(Boolean))].map(brand => (
                    <label key={brand} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid={`filter-brand-${brand}`}
                        checked={filters.brand.includes(brand)}
                        onChange={() => toggleFilter('brand', brand)}
                        className="w-3 h-3 accent-purple-500"
                      />
                      <span className="text-xs">{brand}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Color Filter */}
              <div>
                <p className="text-xs font-medium mb-1.5 text-white/70">Color</p>
                <div className="space-y-1 max-h-20 overflow-y-auto">
                  {[...new Set(items.map(i => i.color).filter(Boolean))].map(color => (
                    <label key={color} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid={`filter-color-${color}`}
                        checked={filters.color.includes(color)}
                        onChange={() => toggleFilter('color', color)}
                        className="w-3 h-3 accent-purple-500"
                      />
                      <span className="text-xs">{color}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Season Filter */}
              <div>
                <p className="text-xs font-medium mb-1.5 text-white/70">Season</p>
                <div className="space-y-1 max-h-20 overflow-y-auto">
                  {[...new Set(items.map(i => i.season).filter(Boolean))].map(season => (
                    <label key={season} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid={`filter-season-${season}`}
                        checked={filters.season.includes(season)}
                        onChange={() => toggleFilter('season', season)}
                        className="w-3 h-3 accent-purple-500"
                      />
                      <span className="text-xs">{season}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Items Display - Responsive Grid by Category */}
          {filteredItems.length === 0 ? (
            <div className="glass-card p-8 text-center">
              <p className="text-white/60 text-sm">
                {items.length === 0 
                  ? "No items yet. Upload your first item!" 
                  : "No items match your filters."}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Upper Items Section */}
              {filteredItems.filter(i => i.category === 'upper').length > 0 && (
                <div className="glass-card p-4">
                  <h2 className="text-xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                    Upper Items ({filteredItems.filter(i => i.category === 'upper').length})
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                    {filteredItems.filter(i => i.category === 'upper').map((item) => (
                      <div
                        key={item.id}
                        data-testid={`clothing-item-${item.id}`}
                        className="glass-card-hover p-2 space-y-2"
                      >
                        {/* Thumbnail - white inner frame with user upload display */}
                        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent">
                          <div className="w-full h-full bg-white rounded-md p-1.5 flex items-center justify-center">
                            <img
                              src={toBackendUrl(item.thumbnailUrl)}
                              alt={item.name}
                              className="w-full h-full object-contain bg-white"
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          </div>
                        </div>

                        {/* Info */}
                        <div className="space-y-1">
                          <h3 className="font-semibold text-xs truncate">{item.name}</h3>
                          {item.color && <p className="text-xs text-white/60 truncate">{item.color}</p>}
                          {item.style && <p className="text-xs text-white/50 truncate">{item.style}</p>}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setEditModalOpen(true);
                            }}
                            data-testid={`edit-item-${item.id}`}
                            className="flex-1 glass-input py-1 text-xs flex items-center justify-center gap-1 hover:bg-white/10"
                          >
                            <Edit2 size={11} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            data-testid={`delete-item-${item.id}`}
                            className="px-2 glass-input hover:bg-red-500/20 text-red-400"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lower Items Section */}
              {filteredItems.filter(i => i.category === 'lower').length > 0 && (
                <div className="glass-card p-4">
                  <h2 className="text-xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    Lower Items ({filteredItems.filter(i => i.category === 'lower').length})
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                    {filteredItems.filter(i => i.category === 'lower').map((item) => (
                      <div
                        key={item.id}
                        data-testid={`clothing-item-${item.id}`}
                        className="glass-card-hover p-2 space-y-2"
                      >
                        {/* Thumbnail - white inner frame with user upload display */}
                        <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent">
                          <div className="w-full h-full bg-white rounded-md p-1.5 flex items-center justify-center">
                            <img
                              src={toBackendUrl(item.thumbnailUrl)}
                              alt={item.name}
                              className="w-full h-full object-contain bg-white"
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          </div>
                        </div>

                        {/* Info */}
                        <div className="space-y-1">
                          <h3 className="font-semibold text-xs truncate">{item.name}</h3>
                          {item.color && <p className="text-xs text-white/60 truncate">{item.color}</p>}
                          {item.style && <p className="text-xs text-white/50 truncate">{item.style}</p>}
                        </div>

                        {/* Actions */}
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setEditModalOpen(true);
                            }}
                            data-testid={`edit-item-${item.id}`}
                            className="flex-1 glass-input py-1 text-xs flex items-center justify-center gap-1 hover:bg-white/10"
                          >
                            <Edit2 size={11} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            data-testid={`delete-item-${item.id}`}
                            className="px-2 glass-input hover:bg-red-500/20 text-red-400"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </MainContent>

      {/* Upload Modal with Tabs */}
      <Dialog open={uploadModalOpen} onOpenChange={(open) => {
        setUploadModalOpen(open);
        if (!open) setUploadTab('local'); // Reset to local tab on close
      }}>
        <DialogContent className="glass-card border-white/20 max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Clothing Item</DialogTitle>
          </DialogHeader>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-white/10 pb-2">
            <button
              type="button"
              onClick={() => setUploadTab('local')}
              className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
                uploadTab === 'local'
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Upload size={16} className="inline mr-2" />
              Upload from Computer
            </button>
            <button
              type="button"
              onClick={() => setUploadTab('library')}
              className={`px-4 py-2 rounded-t-lg text-sm font-medium transition-colors ${
                uploadTab === 'library'
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Plus size={16} className="inline mr-2" />
              Choose from Library
            </button>
          </div>

          {/* Local Upload Tab */}
          {uploadTab === 'local' && (
            <form onSubmit={handleUpload} className="space-y-4" data-testid="upload-form">
            <div className="grid grid-cols-2 gap-4 p-4 bg-white/5 rounded-lg">
              <div>
                <Label className="text-yellow-400 flex items-center gap-2">
                  <Upload size={16} />
                  3D Model File * (GLB/GLTF)
                </Label>
                <input
                  type="file"
                  name="file"
                  accept=".glb,.gltf"
                  required
                  data-testid="upload-file-input"
                  className="glass-input mt-2 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-purple-500/20 file:text-purple-300 hover:file:bg-purple-500/30"
                />
              </div>

              <div>
                <Label className="text-blue-400 flex items-center gap-2">
                  <Upload size={16} />
                  Thumbnail Image (Optional)
                </Label>
                <input
                  type="file"
                  name="thumbnail"
                  accept=".png,.jpg,.jpeg,.webp"
                  data-testid="upload-thumbnail-input"
                  className="glass-input mt-2 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-blue-500/20 file:text-blue-300 hover:file:bg-blue-500/30"
                />
                <p className="text-xs text-white/50 mt-1">
                  Auto-generated if not provided
                </p>
              </div>
            </div>

            <div>
              <Label>Name</Label>
              <input
                type="text"
                name="name"
                required
                data-testid="upload-name-input"
                className="glass-input"
                placeholder="Item name"
              />
            </div>

            <div>
              <Label>Category</Label>
              <select
                name="category"
                required
                data-testid="upload-category-select"
                className="glass-input"
              >
                <option value="">Select category</option>
                <option value="upper">Upper</option>
                <option value="lower">Lower</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Color</Label>
                <input
                  type="text"
                  name="color"
                  data-testid="upload-color-input"
                  className="glass-input"
                  placeholder="e.g., Blue"
                />
              </div>

              <div>
                <Label>Brand</Label>
                <input
                  type="text"
                  name="brand"
                  data-testid="upload-brand-input"
                  className="glass-input"
                  placeholder="e.g., Nike"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Style (Optional)</Label>
                <select
                  name="style"
                  data-testid="upload-style-input"
                  className="glass-input"
                >
                  <option value="">Select style</option>
                  <option value="Casual">Casual</option>
                  <option value="Formal">Formal</option>
                  <option value="Sporty">Sporty</option>
                  <option value="Party">Party</option>
                  <option value="Business">Business</option>
                  <option value="Street Style">Street Style</option>
                </select>
              </div>

              <div>
                <Label>Occasion (Optional)</Label>
                <select
                  name="occasion"
                  data-testid="upload-occasion-input"
                  className="glass-input"
                >
                  <option value="">Select occasion</option>
                  <option value="Work">Work</option>
                  <option value="Date">Date</option>
                  <option value="Gym">Gym</option>
                  <option value="Interview">Interview</option>
                  <option value="Casual Outing">Casual Outing</option>
                </select>
              </div>
            </div>

            <div>
              <Label>Season (Optional)</Label>
              <input
                type="text"
                name="season"
                data-testid="upload-season-input"
                className="glass-input"
                placeholder="e.g., Summer"
              />
            </div>

            <div>
              <Label>Custom Tags (comma-separated)</Label>
              <input
                type="text"
                name="custom_tags"
                data-testid="upload-tags-input"
                className="glass-input"
                placeholder="e.g., favorite, vintage, formal"
              />
            </div>

            <div className="flex gap-2">
              <button type="submit" data-testid="upload-submit-btn" className="gradient-button flex-1">
                Upload
              </button>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="glass-input px-6"
              >
                Cancel
              </button>
            </div>
          </form>
          )}

          {/* Library Tab */}
          {uploadTab === 'library' && (
            <div className="space-y-4">
              {libraryLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="loading-spinner"></div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-white/60">
                      Choose from our curated collection of clothing items. These will be added to your closet.
                    </p>
                    <button
                      onClick={() => setLibraryUploadModalOpen(true)}
                      className="gradient-button px-4 py-2 text-sm flex items-center gap-2"
                    >
                      <Upload size={16} />
                      Upload to Library
                    </button>
                  </div>

                  {/* Category Sections */}
                  <div className="space-y-8">
                    {/* Upper Items */}
                    {libraryItems.filter(i => i.category === 'upper').length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Upper Items</h3>

                        <div className="relative group">
                          <button
                            type="button"
                            onClick={() => scrollCarousel(upperCarouselRef, 'left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                            aria-label="Scroll left"
                          >
                            <ChevronLeft size={20} />
                          </button>

                          <div ref={upperCarouselRef} className="flex gap-4 overflow-x-auto pb-2 px-12 scroll-smooth" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.2) transparent' }}>
                            {libraryItems.filter(i => i.category === 'upper').map((item) => (
                              <div
                                key={item.id}
                                className="glass-card-hover p-3 w-40 flex-shrink-0 space-y-3 cursor-pointer group/card rounded-lg transition-all hover:shadow-lg"
                                onClick={() => handleAddFromLibrary(item.id)}
                              >
                                <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent flex items-center justify-center">
                                  <div className="w-full h-full bg-white rounded-md p-2 flex items-center justify-center">
                                    <img
                                      src={toBackendUrl(item.thumbnailUrl)}
                                      alt={item.name}
                                      className="w-full h-full object-contain bg-white"
                                      onError={(e) => { e.target.style.display = 'none'; }}
                                    />
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-sm font-medium truncate">{item.name}</p>
                                  <p className="text-xs text-white/60">{item.style || 'Library Item'}</p>
                                  {item.color && <p className="text-xs text-white/50">{item.color}</p>}
                                </div>
                                <button className="w-full gradient-button py-2 text-xs rounded-md font-medium opacity-0 group-hover/card:opacity-100 transition-opacity">
                                  Add to Closet
                                </button>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => scrollCarousel(upperCarouselRef, 'right')}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                            aria-label="Scroll right"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Lower Items */}
                    {libraryItems.filter(i => i.category === 'lower').length > 0 && (
                      <div className="space-y-4">
                        <h3 className="text-lg font-semibold">Lower Items</h3>

                        <div className="relative group">
                          <button
                            type="button"
                            onClick={() => scrollCarousel(lowerCarouselRef, 'left')}
                            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                            aria-label="Scroll left"
                          >
                            <ChevronLeft size={20} />
                          </button>

                          <div ref={lowerCarouselRef} className="flex gap-4 overflow-x-auto pb-2 px-12 scroll-smooth" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.2) transparent' }}>
                            {libraryItems.filter(i => i.category === 'lower').map((item) => (
                              <div
                                key={item.id}
                                className="glass-card-hover p-3 w-40 flex-shrink-0 space-y-3 cursor-pointer group/card rounded-lg transition-all hover:shadow-lg"
                                onClick={() => handleAddFromLibrary(item.id)}
                              >
                                <div className="aspect-[3/4] rounded-lg overflow-hidden bg-transparent flex items-center justify-center">
                                  <div className="w-full h-full bg-white rounded-md p-2 flex items-center justify-center">
                                    <img
                                      src={toBackendUrl(item.thumbnailUrl)}
                                      alt={item.name}
                                      className="w-full h-full object-contain bg-white"
                                      onError={(e) => { e.target.style.display = 'none'; }}
                                    />
                                  </div>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-sm font-medium truncate">{item.name}</p>
                                  <p className="text-xs text-white/60">{item.style || 'Library Item'}</p>
                                  {item.color && <p className="text-xs text-white/50">{item.color}</p>}
                                </div>
                                <button className="w-full gradient-button py-2 text-xs rounded-md font-medium opacity-0 group-hover/card:opacity-100 transition-opacity">
                                  Add to Closet
                                </button>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => scrollCarousel(lowerCarouselRef, 'right')}
                            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors opacity-0 group-hover:opacity-100"
                            aria-label="Scroll right"
                          >
                            <ChevronRight size={20} />
                          </button>
                        </div>
                      </div>
                    )}

                    {libraryItems.length === 0 && (
                      <div className="text-center py-12 text-white/60">
                        No library items available yet.
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setUploadModalOpen(false)}
                      className="glass-input px-6 py-2"
                    >
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      {selectedItem && (
        <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
          <DialogContent className="glass-card border-white/20">
            <DialogHeader>
              <DialogTitle>Edit Item</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEdit} className="space-y-4" data-testid="edit-form">
              <div>
                <Label>Name</Label>
                <input
                  type="text"
                  name="name"
                  defaultValue={selectedItem.name}
                  required
                  data-testid="edit-name-input"
                  className="glass-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Color</Label>
                  <input
                    type="text"
                    name="color"
                    defaultValue={selectedItem.color || ''}
                    data-testid="edit-color-input"
                    className="glass-input"
                  />
                </div>

                <div>
                  <Label>Brand</Label>
                  <input
                    type="text"
                    name="brand"
                    defaultValue={selectedItem.brand || ''}
                    data-testid="edit-brand-input"
                    className="glass-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Style</Label>
                  <input
                    type="text"
                    name="style"
                    defaultValue={selectedItem.style || ''}
                    data-testid="edit-style-input"
                    className="glass-input"
                  />
                </div>

                <div>
                  <Label>Season</Label>
                  <input
                    type="text"
                    name="season"
                    defaultValue={selectedItem.season || ''}
                    data-testid="edit-season-input"
                    className="glass-input"
                  />
                </div>
              </div>

              <div>
                <Label>Occasion</Label>
                <input
                  type="text"
                  name="occasion"
                  defaultValue={selectedItem.occasion || ''}
                  data-testid="edit-occasion-input"
                  className="glass-input"
                />
              </div>

              <div>
                <Label>Custom Tags (comma-separated)</Label>
                <input
                  type="text"
                  name="custom_tags"
                  defaultValue={selectedItem.custom_tags?.join(', ') || ''}
                  data-testid="edit-tags-input"
                  className="glass-input"
                />
              </div>

              <div className="flex gap-2">
                <button type="submit" data-testid="edit-submit-btn" className="gradient-button flex-1">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="glass-input px-6"
                >
                  Cancel
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Library Upload Modal */}
      <Dialog open={libraryUploadModalOpen} onOpenChange={setLibraryUploadModalOpen}>
        <DialogContent className="glass-card border-white/20 max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload Item to Library</DialogTitle>
            <p className="text-sm text-white/60 mt-2">
              Upload a new 3D clothing item with thumbnail to the shared library. 
              Both GLB file and thumbnail image are required.
            </p>
          </DialogHeader>
          
          <form onSubmit={handleLibraryUpload} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Item Name *</Label>
                <input
                  type="text"
                  name="name"
                  required
                  className="glass-input"
                  placeholder="e.g., Classic White T-Shirt"
                />
              </div>

              <div>
                <Label>Category *</Label>
                <select name="category" required className="glass-input">
                  <option value="">Select category</option>
                  <option value="upper">Upper</option>
                  <option value="lower">Lower</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Gender *</Label>
                <select name="gender" required className="glass-input">
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>

              <div>
                <Label>Style (Optional)</Label>
                <select name="style" className="glass-input">
                  <option value="">Select style</option>
                  <option value="Casual">Casual</option>
                  <option value="Formal">Formal</option>
                  <option value="Sporty">Sporty</option>
                  <option value="Party">Party</option>
                  <option value="Business">Business</option>
                  <option value="Street Style">Street Style</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Occasion (Optional)</Label>
                <select name="occasion" className="glass-input">
                  <option value="">Select occasion</option>
                  <option value="Work">Work</option>
                  <option value="Date">Date</option>
                  <option value="Gym">Gym</option>
                  <option value="Interview">Interview</option>
                  <option value="Casual Outing">Casual Outing</option>
                </select>
              </div>

              <div>
                <Label>Color (Optional)</Label>
                <input
                  type="text"
                  name="color"
                  className="glass-input"
                  placeholder="e.g., White, Blue"
                />
              </div>
            </div>

            <div>
              <Label>Brand (Optional)</Label>
              <input
                type="text"
                name="brand"
                className="glass-input"
                placeholder="e.g., Library Collection"
                defaultValue="Library Collection"
              />
            </div>

            <div>
              <Label>Description (Optional)</Label>
              <textarea
                name="description"
                className="glass-input"
                rows="2"
                placeholder="Brief description of the item"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 p-4 bg-white/5 rounded-lg">
              <div>
                <Label className="text-yellow-400 flex items-center gap-2">
                  <Upload size={16} />
                  GLB/GLTF File * (3D Model)
                </Label>
                <input
                  type="file"
                  name="glb_file"
                  required
                  accept=".glb,.gltf"
                  className="glass-input mt-2 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-purple-500/20 file:text-purple-300 hover:file:bg-purple-500/30"
                />
                <p className="text-xs text-white/50 mt-1">
                  3D model file (.glb or .gltf)
                </p>
              </div>

              <div>
                <Label className="text-blue-400 flex items-center gap-2">
                  <Upload size={16} />
                  Thumbnail Image * (Preview)
                </Label>
                <input
                  type="file"
                  name="thumbnail"
                  required
                  accept=".png,.jpg,.jpeg,.webp"
                  className="glass-input mt-2 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-blue-500/20 file:text-blue-300 hover:file:bg-blue-500/30"
                />
                <p className="text-xs text-white/50 mt-1">
                  Image file (.png, .jpg, .jpeg, .webp)
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-4 border-t border-white/10">
              <button type="submit" className="gradient-button flex-1 py-3">
                Upload to Library
              </button>
              <button
                type="button"
                onClick={() => setLibraryUploadModalOpen(false)}
                className="glass-input px-6"
              >
                Cancel
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DigitalCloset;
