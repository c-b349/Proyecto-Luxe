import { Component, OnInit, inject, signal } from '@angular/core';
import { ProductosService } from '../../services/productos.service'; 
import { CarritoService } from '../../services/carrito.service';
import { Producto } from '../../models/producto.model'; 
import { CommonModule } from '@angular/common'; 

@Component({
  selector: 'app-catalogo',       
  standalone: true,               
  imports: [CommonModule],        
  templateUrl: './catalogo.html',
  styleUrls: ['./catalogo.css'],  
})
export class CatalogoComponent implements OnInit {
  private productosService = inject(ProductosService);
  private carritoService = inject(CarritoService);
  productos: Producto[] = [];
  mensaje = signal(false);

  ngOnInit(): void {
    
    
    this.productosService.getProductos().subscribe({
      next: (data: Producto[]) => {  
  this.productos = [...data]; 
        console.log('Productos recibidos: ', data);
      },
      error: (err: unknown) => {     
        console.error('Error al obtener productos: ', err);
      }
    });
  }

  agregar(producto: Producto) {
    this.carritoService.agregar(producto);
    this.mensaje.set(true);
    setTimeout(() => this.mensaje.set(false), 2000);
  }
}