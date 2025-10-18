import { useState } from 'react';
import '../styles/Products.css';

const Products = () => {
  const [products, setProducts] = useState([
    { id: 1, name: 'Rosas Rojas', category: 'Flores', price: 25.00, stock: 45, image: '🌹' },
    { id: 2, name: 'Arreglo Premium', category: 'Arreglos', price: 85.00, stock: 12, image: '💐' },
    { id: 3, name: 'Lirios Blancos', category: 'Flores', price: 30.00, stock: 28, image: '🌺' },
    { id: 4, name: 'Jarrón Cristal', category: 'Accesorios', price: 45.00, stock: 8, image: '🏺' },
    { id: 5, name: 'Orquídeas', category: 'Flores', price: 55.00, stock: 15, image: '🌸' },
    { id: 6, name: 'Arreglo Boda', category: 'Arreglos', price: 120.00, stock: 6, image: '💒' },
    { id: 7, name: 'Girasoles', category: 'Flores', price: 20.00, stock: 35, image: '🌻' },
    { id: 8, name: 'Cinta Decorativa', category: 'Accesorios', price: 5.00, stock: 50, image: '🎀' }
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [showModal, setShowModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'Flores',
    price: '',
    stock: '',
    image: '🌹'
  });

  const categories = ['Todas', 'Flores', 'Arreglos', 'Accesorios'];

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Todas' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAddProduct = (e) => {
    e.preventDefault();
    const product = {
      id: products.length + 1,
      name: newProduct.name,
      category: newProduct.category,
      price: parseFloat(newProduct.price),
      stock: parseInt(newProduct.stock),
      image: newProduct.image
    };
    setProducts([...products, product]);
    setShowModal(false);
    setNewProduct({ name: '', category: 'Flores', price: '', stock: '', image: '🌹' });
  };

  const handleDelete = (id) => {
    setProducts(products.filter(p => p.id !== id));
  };

  return (
    <div className="products-page">
      <div className="products-header">
        <h1>Productos</h1>
        <button className="add-product-btn" onClick={() => setShowModal(true)}>
          ➕ Nuevo Producto
        </button>
      </div>

      <div className="products-controls">
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Buscar productos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="category-filters">
          {categories.map((category) => (
            <button
              key={category}
              className={`filter-btn ${selectedCategory === category ? 'active' : ''}`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="products-grid">
        {filteredProducts.map((product) => (
          <div key={product.id} className="product-card">
            <div className="product-image">{product.image}</div>
            <div className="product-info">
              <h3>{product.name}</h3>
              <span className="product-category">{product.category}</span>
              <div className="product-details">
                <p className="product-price">${product.price.toFixed(2)}</p>
                <p className="product-stock">Stock: {product.stock}</p>
              </div>
            </div>
            <div className="product-actions">
              <button className="edit-btn">✏️ Editar</button>
              <button className="delete-btn" onClick={() => handleDelete(product.id)}>
                🗑️ Eliminar
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="no-results">
          <p>😔 No se encontraron productos</p>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Nuevo Producto</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddProduct}>
              <div className="form-group">
                <label>Nombre del Producto</label>
                <input
                  type="text"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Categoría</label>
                <select
                  value={newProduct.category}
                  onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                >
                  <option value="Flores">Flores</option>
                  <option value="Arreglos">Arreglos</option>
                  <option value="Accesorios">Accesorios</option>
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Precio</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({...newProduct, stock: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Emoji/Icono</label>
                <input
                  type="text"
                  value={newProduct.image}
                  onChange={(e) => setNewProduct({...newProduct, image: e.target.value})}
                  maxLength="2"
                />
              </div>
              <button type="submit" className="submit-btn">Crear Producto</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
