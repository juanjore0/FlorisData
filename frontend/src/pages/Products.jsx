import { useMemo, useState } from 'react';
import { Button, Modal, Form, FormGroup, FormRow, Input, Select, Card, Table } from '@/components/common';
import '../styles/Products.css';

const Products = () => {
  const [products, setProducts] = useState([
    { id: 1, name: 'Rosas Rojas', category: 'Flores', price: 25.0, stock: 45, image: '🌹', status: 'Available' },
    { id: 2, name: 'Arreglo Premium', category: 'Arreglos', price: 85.0, stock: 12, image: '💐', status: 'Available' },
    { id: 3, name: 'Lirios Blancos', category: 'Flores', price: 30.0, stock: 28, image: '🌺', status: 'Available' },
    { id: 4, name: 'Jarrón Cristal', category: 'Accesorios', price: 45.0, stock: 8, image: '🏺', status: 'Available' },
    { id: 5, name: 'Orquídeas', category: 'Flores', price: 55.0, stock: 15, image: '🌸', status: 'Unavailable' },
    { id: 6, name: 'Arreglo Boda', category: 'Arreglos', price: 120.0, stock: 6, image: '💒', status: 'Available' },
    { id: 7, name: 'Girasoles', category: 'Flores', price: 20.0, stock: 35, image: '🌻', status: 'Available' },
    { id: 8, name: 'Cinta Decorativa', category: 'Accesorios', price: 5.0, stock: 50, image: '🎀', status: 'Available' },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [showModal, setShowModal] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'Flores',
    price: '',
    stock: '',
    image: '🌹',
    status: 'Available',
  });

  const categories = ['Todas', 'Flores', 'Arreglos', 'Accesorios'];

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchTerm, selectedCategory]);

  const columns = [
    { key: 'image', title: ' ', render: (v) => <span style={{ fontSize: 20 }}>{v}</span> },
    { key: 'name', title: 'Producto' },
    { key: 'category', title: 'Categoría' },
    { key: 'stock', title: 'Stock' },
    { key: 'price', title: 'Precio', render: (v) => `$${Number(v).toFixed(2)}` },
    { key: 'status', title: 'Estado', render: (v) => (
      <span className={`status-badge status-badge--${String(v).toLowerCase()}`}>{v}</span>
    ) },
  ];

  const handleAddProduct = (e) => {
    e?.preventDefault?.();
    const product = {
      id: products.length + 1,
      name: newProduct.name,
      category: newProduct.category,
      price: parseFloat(newProduct.price),
      stock: parseInt(newProduct.stock),
      image: newProduct.image,
      status: newProduct.status,
    };
    setProducts((prev) => [...prev, product]);
    setShowModal(false);
    setNewProduct({ name: '', category: 'Flores', price: '', stock: '', image: '🌹', status: 'Available' });
  };

  const handleDelete = (id) => setProducts((prev) => prev.filter((p) => p.id !== id));

  return (
    <div className="products-page">
      <div className="products-header">
        <h1>Productos</h1>
        <Button variant="primary" onClick={() => setShowModal(true)} icon="➕">
          Nuevo Producto
        </Button>
      </div>

      <Card padding="medium" shadow="small" className="products-controls">
        <div className="controls-grid">
          <Input
            id="search"
            label="Buscar"
            placeholder="Buscar productos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<span>🔍</span>}
          />
          <Select
            id="category"
            label="Categoría"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            options={categories.map((c) => ({ label: c, value: c }))}
          />
        </div>
      </Card>

      <Card padding="medium" shadow="small">
        <Table
          columns={columns}
          data={filteredProducts}
          selectable
          selectedRows={selectedRows}
          onSelectionChange={setSelectedRows}
          actions={(row) => (
            <>
              <Button size="small" variant="secondary">Editar</Button>
              <Button size="small" variant="danger" onClick={() => handleDelete(row.id)}>
                Eliminar
              </Button>
            </>
          )}
        />
      </Card>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Nuevo Producto"
      >
        <Form onSubmit={handleAddProduct}>
          <FormRow columns={2}>
            <FormGroup>
              <Input
                id="name"
                label="Nombre del Producto"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                required
              />
            </FormGroup>
            <FormGroup>
              <Select
                id="category-select"
                label="Categoría"
                value={newProduct.category}
                onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                options={[
                  { label: 'Flores', value: 'Flores' },
                  { label: 'Arreglos', value: 'Arreglos' },
                  { label: 'Accesorios', value: 'Accesorios' },
                ]}
              />
            </FormGroup>
          </FormRow>

          <FormRow columns={2}>
            <FormGroup>
              <Input
                id="price"
                label="Precio"
                type="number"
                step="0.01"
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                required
              />
            </FormGroup>
            <FormGroup>
              <Input
                id="stock"
                label="Stock"
                type="number"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                required
              />
            </FormGroup>
          </FormRow>

          <FormRow columns={2}>
            <FormGroup>
              <Input
                id="image"
                label="Emoji/Icono"
                value={newProduct.image}
                onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
                maxLength={2}
              />
            </FormGroup>
            <FormGroup>
              <Select
                id="status"
                label="Estado"
                value={newProduct.status}
                onChange={(e) => setNewProduct({ ...newProduct, status: e.target.value })}
                options={[
                  { label: 'Disponible', value: 'Available' },
                  { label: 'No disponible', value: 'Unavailable' },
                ]}
              />
            </FormGroup>
          </FormRow>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '.5rem', marginTop: '1rem' }}>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit">
              Crear Producto
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};

export default Products;
