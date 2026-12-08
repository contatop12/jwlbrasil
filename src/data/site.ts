/**
 * Dados institucionais da JWL Brasil. Tudo que é texto fixo do site e muda pouco fica aqui.
 * Produtos: products.json · Lojas: stores.json
 */

export const SITE_URL = 'https://jwlbrasil.com.br';
export const FOUNDED = 1995;
export const YEARS = new Date().getFullYear() - FOUNDED;

export const company = {
  name: 'JWL Brasil',
  legalName: 'Pei Liang Comércio de Importação e Exportação Ltda',
  slogan: 'Fale bem. Fale JWL.',
  description:
    'Fabricante e importadora brasileira de áudio profissional desde 1995: microfones com e sem fio UHF, mesas de som, interfaces de áudio e acessórios, com assistência técnica própria em São Paulo.',
  phone: { display: '(11) 3349-7800', e164: '+551133497800' },
  whatsapp: { display: '(11) 99850-2939', number: '5511998502939' },
  emails: { vendas: 'vendas@jwlbrasil.com.br', assistencia: 'assistencia@jwlbrasil.com.br' },
  address: {
    street: 'Rua Nicolau Ancona Lopez, 65',
    district: 'Cambuci',
    city: 'São Paulo',
    uf: 'SP',
    cep: '01522-010',
  },
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Rua+Nicolau+Ancona+Lopez%2C+65+-+Cambuci%2C+S%C3%A3o+Paulo+-+SP%2C+01522-010',
  social: {
    instagram: 'https://www.instagram.com/jwlbrasil/',
    facebook: 'https://www.facebook.com/jwlbrasil',
    youtube: 'https://www.youtube.com/watch?v=9htb2D-jJCo',
  },
  videoId: '9htb2D-jJCo',
  warrantyMonths: 6,
  gtag: 'GT-P84MMDT',
};

export const waLink = (text: string): string => `https://wa.me/${company.whatsapp.number}?text=${encodeURIComponent(text)}`;
export const fullAddress = `${company.address.street} — ${company.address.district}, ${company.address.city}/${company.address.uf}, CEP ${company.address.cep}`;

export interface Category {
  slug: string;
  name: string;
  /** nome no singular, para frases ("um microfone sem fio") */
  singular: string;
  short: string;
  intro: string[];
  faq: { q: string; a: string }[];
  cover: string;
}

export const categories: Category[] = [
  {
    slug: 'microfone-sem-fio',
    name: 'Microfones sem fio',
    singular: 'microfone sem fio',
    short: 'Sistemas UHF de bastão, headset e lapela, com receptor e frequências fixas ou ajustáveis.',
    intro: [
      'Os microfones sem fio JWL trabalham na faixa UHF (entre 614 e 698 MHz, conforme o modelo) e vêm com receptor próprio. Há kits com dois bastões, bastão + headset e dois headsets, além de modelos multifrequenciais com 16 ou 100 canais para quem usa vários sistemas no mesmo palco.',
      'São usados em igrejas, escolas, eventos, bandas e locução. Todos passam por teste de qualidade antes de sair da fábrica e contam com assistência técnica própria em São Paulo, inclusive para ajuste de frequência.',
    ],
    faq: [
      { q: 'Qual a diferença entre microfone sem fio de frequência fixa e multifrequencial?', a: 'O de frequência fixa opera sempre no mesmo canal, o que é simples e estável para uso com um único sistema. O multifrequencial (como U-685, U-685A, HMA-202 e HMA-802) permite trocar o canal, útil quando há vários microfones no mesmo ambiente ou interferência de outros equipamentos.' },
      { q: 'Qual o alcance de um microfone sem fio JWL?', a: 'Depende do modelo: a linha U-585 alcança até 100 metros em campo aberto, a U-8017 até 60 metros e os modelos HMA e U-685 entre 50 e 100 metros sem barreiras. Paredes e estruturas metálicas reduzem esse alcance.' },
      { q: 'Quanto tempo dura a pilha do microfone sem fio?', a: 'Os microfones das linhas U-585 e U-8017 usam 2 pilhas AA e funcionam até 6 horas; os U-685 e U-685A, de 4 a 8 horas. Pilhas alcalinas novas garantem o melhor desempenho.' },
    ],
    cover: 'site/cat-microfones.jpg',
  },
  {
    slug: 'microfone-com-fio',
    name: 'Microfones com fio',
    singular: 'microfone com fio',
    short: 'Microfones dinâmicos de mão, headset e lapela para voz e instrumentos.',
    intro: [
      'A linha de microfones com fio reúne modelos dinâmicos unidirecionais para voz e instrumentos (BA-58, BT-58A, MI-58, SM-57 e outros), um headset com mini XLR para sistemas sem fio e o microfone de lapela J-M1 para gravação e apresentações.',
      'Microfones dinâmicos são resistentes, não precisam de alimentação e captam principalmente o som que está à frente deles, reduzindo microfonia em palcos e igrejas. Vários modelos têm chave liga/desliga no corpo.',
    ],
    faq: [
      { q: 'Microfone dinâmico precisa de phantom power?', a: 'Não. Os microfones dinâmicos JWL funcionam sem alimentação: basta ligar o cabo P10 ou XLR na mesa de som, caixa ativa ou interface. O phantom power só é necessário para microfones condensadores.' },
      { q: 'Qual microfone com fio escolher para voz em igreja ou palco?', a: 'Para voz, os dinâmicos unidirecionais como BA-58, BT-58A e MI-58 são os mais indicados: captam a voz de frente e rejeitam o som do ambiente, diminuindo a microfonia. Modelos com chave liga/desliga ajudam quem fala em vários momentos.' },
    ],
    cover: 'produtos/bt-58a-1.png',
  },
  {
    slug: 'mesa-de-som',
    name: 'Mesas de som',
    singular: 'mesa de som',
    short: 'Mixers de 4 a 16 canais com efeitos, Bluetooth, USB e phantom power 48 V.',
    intro: [
      'As mesas de som JWL vão do compacto MX-402i, com 4 canais e interface USB, às linhas HMX-8, HMX-12 e HMX-16, com entradas combo P10/XLR, equalizador de 3 bandas por canal, equalizador gráfico de 7 bandas, 256 efeitos de reverb, Bluetooth e entrada USB.',
      'Todas oferecem phantom power de 48 V para microfones condensadores e servem para igrejas, bandas, escolas, eventos e home studio.',
    ],
    faq: [
      { q: 'Quantos canais de mesa de som eu preciso?', a: 'Some todos os microfones e instrumentos que vão tocar ao mesmo tempo e deixe uma ou duas entradas livres. Para um culto ou apresentação pequena, 4 a 8 canais costumam bastar; bandas completas usam 12 ou 16 canais.' },
      { q: 'As mesas de som JWL têm Bluetooth?', a: 'Sim. As linhas HMX-8, HMX-12, HMX-16 e a MX-402i têm Bluetooth para tocar músicas do celular, além de entrada USB.' },
    ],
    cover: 'site/cat-mesas.jpg',
  },
  {
    slug: 'interface-de-audio',
    name: 'Interfaces de áudio',
    singular: 'interface de áudio',
    short: 'Interfaces USB-C de 2 e 4 canais, 24 bits / 192 kHz, para gravar em casa ou no estúdio.',
    intro: [
      'As interfaces JI-22 e JI-44 ligam microfones e instrumentos ao computador pela porta USB-C, com conversão de 24 bits / 192 kHz, phantom power, chave Hi-Z para guitarra e baixo e função loopback para transmissões ao vivo.',
      'São plug and play: funcionam sem instalar driver na maioria dos sistemas e servem para podcast, gravação de voz, home studio e lives.',
    ],
    faq: [
      { q: 'Para que serve uma interface de áudio?', a: 'Ela converte o sinal de microfones e instrumentos em áudio digital de alta qualidade para o computador e devolve o som para fones e monitores com baixa latência. É o equipamento básico de qualquer home studio, podcast ou live.' },
      { q: 'Qual a diferença entre a JI-22 e a JI-44?', a: 'A JI-22 tem 2 entradas e 2 saídas simultâneas (2×2), ideal para uma voz e um instrumento. A JI-44 tem 4×4, com mais entradas de microfone, linha e instrumento e duas saídas de fone, para gravar mais fontes ao mesmo tempo.' },
    ],
    cover: 'produtos/ji-44-interface-de-audio-1.jpg',
  },
  {
    slug: 'transmisor-sem-fio',
    name: 'Transmissores sem fio',
    singular: 'transmissor sem fio',
    short: 'Transmissores XLR que tornam sem fio qualquer microfone com cabo.',
    intro: [
      'O HMA-501 é um par de transmissor e receptor com conectores XLR: encaixe um no microfone e o outro na mesa de som para usar um microfone com fio sem cabo. Ele opera entre 614 e 698 MHz, tem 16 frequências e bateria de lítio recarregável integrada.',
    ],
    faq: [
      { q: 'Dá para transformar um microfone com fio em sem fio?', a: 'Sim. Com um transmissor XLR como o HMA-501, o microfone dinâmico com fio passa a enviar o sinal sem cabo até o receptor ligado à mesa, com alcance de cerca de 30 metros.' },
    ],
    cover: 'site/cat-transmissor.jpg',
  },
  {
    slug: 'acessorios',
    name: 'Acessórios',
    singular: 'acessório',
    short: 'Plugs XLR, globos, cápsulas, copos de pilha e fontes originais.',
    intro: [
      'Peças originais para manter seus equipamentos JWL funcionando: plugs XLR macho e fêmea em metal e borracha, globos de aço para microfones, cápsulas e copos de pilha da linha U-585 e a fonte bivolt para os receptores U-585 e U-8017.',
    ],
    faq: [
      { q: 'Onde encontro peças de reposição para o microfone U-585?', a: 'Globo, cápsula, copo de pilhas e fonte do U-585 são vendidos pelas lojas revendedoras JWL. A assistência técnica em São Paulo também faz a troca de peças e o ajuste do equipamento.' },
    ],
    cover: 'site/cat-acessorios.jpg',
  },
  {
    slug: 'edicao-limitada',
    name: 'Edição limitada',
    singular: 'edição limitada',
    short: 'Modelos especiais produzidos em quantidade reduzida.',
    intro: ['Séries especiais de microfones JWL, com acabamento diferenciado e produção limitada. Quando acabam no estoque das revendas, não são repostos.'],
    faq: [],
    cover: 'produtos/u-588-1.png',
  },
];

export const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));

export const reviews = [
  { name: 'Edson V.', date: '2023-08-24', text: 'Obrigado pelo atendimento! Recepção e equipe técnica nota 10.' },
  { name: 'Marcelo S.', date: '2023-08-02', text: 'Precisei da assistência e fui extremamente bem atendido, com solução na mesma hora. O local é muito limpo e a área da assistência muito bem organizada. Já gostava do produto e agora fiquei mais feliz com o atendimento.' },
  { name: 'Ana O.', date: '2023-03-22', text: 'Muito bom, recomendo.' },
  { name: 'Edvaldo S.', date: '2023-01-31', text: 'Produtos de altíssima qualidade.' },
];
export const reviewsTotal = 29;

export const homeFaq = [
  { q: 'A JWL Brasil é uma marca brasileira?', a: `Sim. A JWL Brasil foi fundada em ${FOUNDED} em São Paulo e atua há mais de ${YEARS - 1} anos na fabricação, importação e exportação de equipamentos de áudio profissional, com sede e assistência técnica no bairro do Cambuci.` },
  { q: 'Onde comprar produtos JWL?', a: 'Os produtos JWL são vendidos por mais de 320 lojas revendedoras em 24 estados. Na página Lojas você busca por CEP, cidade ou estado e vê endereço e telefone da revenda mais próxima.' },
  { q: 'Qual a garantia dos produtos JWL?', a: `Todos os produtos têm garantia de ${company.warrantyMonths} meses a partir da data da compra, além de assistência técnica permanente para o consumidor final.` },
  { q: 'A JWL faz ajuste de frequência de microfone sem fio?', a: `Sim. A assistência técnica ajusta a frequência dos microfones JWL. Fale pelo WhatsApp ${company.whatsapp.display} ou pelo e-mail ${company.emails.assistencia} para saber como enviar ou levar o equipamento.` },
  { q: 'Como saber se o meu microfone U-585 é original?', a: 'Desconfie de frequências acima de 700 MHz, bastão com fundo todo de plástico, número de série ausente ou diferente entre microfone, base e manual de garantia, e embalagem que não corresponde ao conteúdo. Compre só em revendedores credenciados.' },
    { q: 'Como conferir a homologação Anatel de um microfone sem fio?', a: 'Todo equipamento de radiofrequência vendido no Brasil, como microfones e transmissores sem fio, precisa de homologação da Anatel. Procure o selo e o número de homologação na embalagem e na etiqueta do produto e, na dúvida, compre em uma revenda credenciada JWL.' },
];

export const supportFaq = [
  { q: 'Qual o prazo de garantia?', a: `${company.warrantyMonths} meses a partir da data da compra, comprovada pela nota fiscal. Guarde a nota e o manual de garantia.` },
  { q: 'Como acionar a assistência técnica?', a: `Envie uma mensagem para o WhatsApp ${company.whatsapp.display} ou um e-mail para ${company.emails.assistencia} com o modelo do produto, o defeito e uma foto da nota fiscal. A equipe orienta se o atendimento pode ser feito a distância ou se o produto deve ser levado à sede.` },
  { q: 'Posso levar o produto pessoalmente?', a: `Sim. A assistência fica na sede da JWL, na ${company.address.street}, Cambuci, São Paulo. Combine o atendimento antes pelo WhatsApp para agilizar.` },
  { q: 'A assistência atende produtos fora da garantia?', a: 'Sim. A assistência técnica é permanente: produtos fora da garantia também são avaliados, com orçamento antes de qualquer conserto.' },
  { q: 'Meu microfone sem fio está com chiado ou interferência. O que fazer?', a: 'Troque as pilhas por alcalinas novas, afaste o receptor de roteadores e celulares e mantenha antena e microfone sem obstáculos metálicos. Se o problema continuar, a assistência pode ajustar a frequência do aparelho.' },
];

export const counterfeitTips = [
  { t: 'Frequência acima de 700 MHz', d: 'O U-585 original trabalha na faixa UHF de 619 a 692 MHz. Frequências muito altas, acima de 700 MHz, indicam produto falsificado.' },
  { t: 'Fundo do bastão todo de plástico', d: 'No falsificado, o fundo do bastão é inteiramente de plástico, sem a janela de infravermelho (IR) do original.' },
  { t: 'Número de série', d: 'Confira o número de série nos microfones, na base receptora e no manual de garantia estendida. Eles precisam existir e coincidir.' },
  { t: 'Embalagem', d: 'As fotos e informações da embalagem devem corresponder exatamente ao produto que está dentro dela.' },
];

export const nav = [
  { href: '/produtos/', label: 'Produtos' },
  { href: '/lojas/', label: 'Onde comprar' },
  { href: '/assistencia-tecnica/', label: 'Assistência técnica' },
  { href: '/sobre-nos/', label: 'Sobre a JWL' },
  { href: '/contato/', label: 'Contato' },
];

export const UF_NAMES: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo',
  GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba',
  PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul',
  RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};
/** Preposição correta antes do nome do estado ("em São Paulo", "na Bahia", "no Ceará"). */
export const UF_PREP: Record<string, string> = {
  AC: 'no', AL: 'em', AP: 'no', AM: 'no', BA: 'na', CE: 'no', DF: 'no', ES: 'no', GO: 'em', MA: 'no', MT: 'em', MS: 'em', MG: 'em',
  PA: 'no', PB: 'na', PR: 'no', PE: 'em', PI: 'no', RJ: 'no', RN: 'no', RS: 'no', RO: 'em', RR: 'em', SC: 'em', SP: 'em', SE: 'em', TO: 'no',
};
/** Código IBGE → UF (malha do mapa). */
export const IBGE_UF: Record<string, string> = {
  '11': 'RO', '12': 'AC', '13': 'AM', '14': 'RR', '15': 'PA', '16': 'AP', '17': 'TO', '21': 'MA', '22': 'PI', '23': 'CE', '24': 'RN',
  '25': 'PB', '26': 'PE', '27': 'AL', '28': 'SE', '29': 'BA', '31': 'MG', '32': 'ES', '33': 'RJ', '35': 'SP', '41': 'PR', '42': 'SC',
  '43': 'RS', '50': 'MS', '51': 'MT', '52': 'GO', '53': 'DF',
};
