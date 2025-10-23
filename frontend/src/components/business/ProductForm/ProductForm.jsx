import { useState } from 'react';
import { Button, Input, Select, FormGroup } from '@/components/common';
import { uploadImage } from '@/api';


const ProductForm = ({ initialValues, onSubmit, onCancel, mode, categories, states }) => {
  const [formData, setFormData] = useState({
    nombre_producto: initialValues?.nombre_producto || '',
    descripcion: initialValues?.descripcion || '',
    precio: initialValues?.precio || '',
    categoria: initialValues?.category || categories[0] || '',
    estado: initialValues?.estado || states[0] || '',
    url_imagen: initialValues?.url_imagen || ''
  });


  const [selectedImage, setSelectedImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(initialValues?.url_imagen || '');


  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };


  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      
      // Crear preview local
      const reader = new FileReader();
      reader.onload = (e) => setPreviewUrl(e.target.result);
      reader.readAsDataURL(file);
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);


    try {
      let finalImageUrl = formData.url_imagen;


      // Si hay una nueva imagen seleccionada, subirla
      if (selectedImage) {
        const uploadResult = await uploadImage(selectedImage);
        finalImageUrl = `http://localhost:5000${uploadResult.url}`;
      }


      // Enviar datos del producto con la URL de la imagen
      onSubmit({
        nombre_producto: formData.nombre_producto,
        descripcion: formData.descripcion,
        precio: parseFloat(formData.precio),
        categoria: formData.categoria,
        estado: formData.estado,
        url_imagen: finalImageUrl
      });
      
    } catch (error) {
      console.error('Error al procesar el formulario:', error);
      alert('Error al subir la imagen. Intenta de nuevo.');
    } finally {
      setUploading(false);
    }
  };


  return (
    <form onSubmit={handleSubmit} className="product-form">
      <FormGroup>
        <Input
          id="nombre_producto"
          name="nombre_producto"
          label="Nombre del Producto"
          value={formData.nombre_producto}
          onChange={handleChange}
          required
        />
      </FormGroup>


      <FormGroup>
        <Input
          id="descripcion"
          name="descripcion"
          label="Descripción"
          value={formData.descripcion}
          onChange={handleChange}
          multiline
          rows={3}
        />
      </FormGroup>


      <FormGroup>
        <Input
          id="precio"
          name="precio"
          label="Precio"
          type="number"
          step="0.01"
          min="0"
          value={formData.precio}
          onChange={handleChange}
          required
        />
      </FormGroup>


      <FormGroup>
        <Select
          id="categoria"
          name="categoria"
          label="Categoría"
          value={formData.categoria}
          onChange={handleChange}
          options={categories.map(cat => ({ label: cat, value: cat }))}
        />
      </FormGroup>


      <FormGroup>
        <Select
          id="estado"
          name="estado"
          label="Estado"
          value={formData.estado}
          onChange={handleChange}
          options={states.map(state => ({ label: state, value: state }))}
        />
      </FormGroup>


      <FormGroup>
        <label htmlFor="image" className="input-label">
          Imagen del Producto
        </label>
        <input
          id="image"
          name="image"
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          className="file-input"
        />
        
        {previewUrl && (
          <div className="image-preview">
            <img 
              src={previewUrl} 
              alt="Preview" 
              style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'cover', marginTop: '10px' }}
            />
          </div>
        )}
      </FormGroup>


      <div className="form-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" disabled={uploading}>
          {uploading ? 'Subiendo...' : (mode === 'edit' ? 'Actualizar' : 'Crear')}
        </Button>
      </div>
    </form>
  );
};


export default ProductForm;
