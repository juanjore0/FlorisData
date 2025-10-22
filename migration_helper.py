#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Script de migración para actualizar código del frontend
de nombres en inglés a nombres en español
"""

import os
import re
from pathlib import Path

# Mapeo de campos antiguos a nuevos
FIELD_MAPPING = {
    # Usuarios
    'userid': 'id_usuario',
    'username': 'nombre_usuario',
    'password': 'contrasena',
    'fullname': 'nombre_completo',
    'email': 'correo',
    'roleid': 'id_rol',
    
    # Productos
    'productid': 'id_producto',
    'productname': 'nombre_producto',
    'categoryid': 'id_categoria',
    'imageurl': 'url_imagen',
    'minstock': 'stock_minimo',
    'currentstock': 'stock_actual',
    
    # Categorías
    'categoryname': 'nombre_categoria',
    
    # Generales
    'status': 'estado',
    'created_at': 'fecha_creacion',
    'updated_at': 'fecha_actualizacion',
    
    # Tablas
    'users': 'usuarios',
    'products': 'productos',
    'categories': 'categorias'
}

# Extensiones de archivos a procesar
FILE_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.vue']

def should_process_file(file_path):
    """Determina si un archivo debe ser procesado"""
    return any(file_path.suffix == ext for ext in FILE_EXTENSIONS)

def backup_file(file_path):
    """Crea una copia de seguridad del archivo"""
    backup_path = file_path.with_suffix(file_path.suffix + '.backup')
    backup_path.write_text(file_path.read_text(encoding='utf-8'), encoding='utf-8')
    return backup_path

def migrate_file_content(content):
    """Migra el contenido de un archivo"""
    changes_made = []
    
    for old_name, new_name in FIELD_MAPPING.items():
        # Patrones para diferentes contextos
        patterns = [
            # Propiedades de objeto: obj.oldname
            (rf'\b(\w+)\.{old_name}\b', rf'\1.{new_name}'),
            
            # Desestructuración: { oldname }
            (rf'\{{\s*{old_name}\s*\}}', rf'{{ {new_name} }}'),
            
            # Keys en objetos: "oldname":
            (rf'["\']({old_name})["\']\s*:', rf'"{new_name}":'),
            
            # Variables/parámetros
            (rf'\b{old_name}\s*=', rf'{new_name} ='),
            
            # En strings de consultas SQL (para casos donde estén hardcodeadas)
            (rf'SELECT\s+.*\b{old_name}\b', lambda m: m.group(0).replace(old_name, new_name)),
        ]
        
        for pattern, replacement in patterns:
            if callable(replacement):
                matches = list(re.finditer(pattern, content, re.IGNORECASE))
                for match in reversed(matches):  # Reverso para no afectar índices
                    new_content = replacement(match)
                    if new_content != match.group(0):
                        content = content[:match.start()] + new_content + content[match.end():]
                        changes_made.append(f"{old_name} -> {new_name}")
            else:
                new_content = re.sub(pattern, replacement, content)
                if new_content != content:
                    changes_made.append(f"{old_name} -> {new_name}")
                    content = new_content
    
    return content, changes_made

def migrate_directory(directory_path, dry_run=True):
    """Migra todos los archivos en un directorio"""
    directory = Path(directory_path)
    
    if not directory.exists():
        print(f"Error: El directorio {directory_path} no existe")
        return
    
    processed_files = []
    
    for file_path in directory.rglob('*'):
        if file_path.is_file() and should_process_file(file_path):
            try:
                content = file_path.read_text(encoding='utf-8')
                new_content, changes = migrate_file_content(content)
                
                if changes:
                    if not dry_run:
                        backup_file(file_path)
                        file_path.write_text(new_content, encoding='utf-8')
                        
                    processed_files.append({
                        'file': str(file_path),
                        'changes': changes
                    })
                    
                    print(f"\n{'[DRY RUN] ' if dry_run else ''}Procesado: {file_path.relative_to(directory)}")
                    for change in changes:
                        print(f"  - {change}")
                        
            except Exception as e:
                print(f"Error procesando {file_path}: {e}")
    
    return processed_files

def generate_compatibility_js():
    """Genera un archivo de utilidades para el frontend"""
    js_content = """
// Utilidades de compatibilidad para la transición de nombres de campos
// Database Field Compatibility Utilities

export const fieldMapping = {
"""
    
    for old_name, new_name in FIELD_MAPPING.items():
        js_content += f'  "{old_name}": "{new_name}",\n'
    
    js_content += """};

// Convierte un objeto del formato antiguo al nuevo
export function convertToNewFormat(data) {
  if (!data || typeof data !== 'object') return data;
  
  const converted = {};
  
  Object.keys(data).forEach(key => {
    const newKey = fieldMapping[key] || key;
    converted[newKey] = data[key];
  });
  
  return converted;
}

// Convierte un objeto del formato nuevo al antiguo
export function convertToOldFormat(data) {
  if (!data || typeof data !== 'object') return data;
  
  const reverseMapping = {};
  Object.keys(fieldMapping).forEach(oldKey => {
    reverseMapping[fieldMapping[oldKey]] = oldKey;
  });
  
  const converted = {};
  
  Object.keys(data).forEach(key => {
    const oldKey = reverseMapping[key] || key;
    converted[oldKey] = data[key];
  });
  
  return converted;
}

// Middleware para APIs
export function apiCompatibilityMiddleware(response) {
  // Convierte respuestas de la API al formato esperado por el frontend
  if (Array.isArray(response)) {
    return response.map(item => ({
      ...item,
      ...convertToOldFormat(item)
    }));
  }
  
  return {
    ...response,
    ...convertToOldFormat(response)
  };
}
"""
    
    return js_content

def main():
    """Función principal"""
    print("=== Script de Migración FlorisData ===")
    print("Este script ayuda a migrar del formato antiguo (inglés) al nuevo (español)")
    
    # Generar archivo de compatibilidad JavaScript
    js_utils = generate_compatibility_js()
    
    utils_path = Path('frontend/src/utils/compatibility.js')
    utils_path.parent.mkdir(parents=True, exist_ok=True)
    utils_path.write_text(js_utils, encoding='utf-8')
    
    print(f"\n✓ Generado archivo de utilidades: {utils_path}")
    
    # Ejemplo de uso
    print("\n=== Instrucciones de uso ===")
    print("1. Ejecuta: python migration_helper.py")
    print("2. El archivo compatibility.js se ha generado en frontend/src/utils/")
    print("3. Importa las utilidades en tu frontend:")
    print("   import { apiCompatibilityMiddleware } from './utils/compatibility';")
    print("4. Usa el middleware en tus llamadas a la API")
    
    print("\n=== Para migrar archivos del frontend (opcional) ===")
    print("Descomenta las siguientes líneas y especifica la ruta de tu frontend:")
    print("# migrate_directory('./frontend/src', dry_run=False)")

if __name__ == '__main__':
    main()
