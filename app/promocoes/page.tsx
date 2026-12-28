import PaginaCategoria from '../../components/categorias/PaginaCategoria';

export default function PromocoesPage() {
  return (
    <PaginaCategoria
      titulo="Comércio Local"
      descricao="Descubra as novidades e ofertas dos comércios da sua cidade. Quer divulgar? Publique gratuitamente até 2 vezes por mês."
      categoriaBanco="Promoções"
      corHero="from-orange-600 to-red-700"
      imagemHero="/images/categorias/promocoes.webp"
      imagemPadrao="/images/categorias/promocoes.webp"
      corDestaque="bg-orange-600"
      placeholderBusca="Pesquisar comércio, produto, serviço ou estabelecimento..."
      textoVazio="Ainda não existem anúncios disponíveis nesta categoria."
    />
  );
}
