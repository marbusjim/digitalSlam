export interface FotoAlbum {
  id: string;
  autorNombre: string;
  createdAt: string;
  url: string;
  thumbUrl: string;
}

export interface PaginaAlbum {
  fotos: FotoAlbum[];
  total: number;
  pagina: number;
  totalPaginas: number;
}
