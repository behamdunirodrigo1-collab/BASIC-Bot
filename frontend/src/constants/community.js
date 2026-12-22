// Espelham DEFAULT_FACTS / DEFAULT_QUOTES de bot/src/utils/defaults.js.
// O bot usa essas listas automaticamente quando a lista configurada está vazia.
export const DEFAULT_FACTS = [
  'O mel é o único alimento produzido por insetos que os humanos consomem.',
  'Um dia em Vênus dura mais do que um ano venusiano.',
  'Os polvos têm três corações.',
  'O som viaja cerca de quatro vezes mais rápido na água do que no ar.',
  'Bananas são tecnicamente bagas, mas morangos não são.',
  'A Torre Eiffel pode ficar cerca de 15 cm mais alta no verão por causa da dilatação térmica.',
  'Formigas não têm pulmões; elas respiram por pequenos orifícios chamados espiráculos.',
  'O cérebro humano usa cerca de 20% de toda a energia do corpo.',
  'Existem mais estrelas no universo observável do que grãos de areia na Terra.',
  'O coração de uma baleia-azul pode pesar mais de 600 kg.',
];

export const DEFAULT_QUOTES = [
  'A persistência é o caminho do êxito. — Charles Chaplin',
  'Não é o mais forte que sobrevive, nem o mais inteligente, mas o que melhor se adapta. — Leon Megginson',
  'A melhor forma de prever o futuro é criá-lo. — Peter Drucker',
  'Tudo o que um sonho precisa para ser realizado é alguém que acredite que ele possa ser realizado. — Roberto Shinyashiki',
  'A jornada de mil milhas começa com um único passo. — Lao-Tsé',
  'O sucesso é a soma de pequenos esforços repetidos dia após dia. — Robert Collier',
  'Não espere por oportunidades, crie-as. — George Bernard Shaw',
  'Acredite que você pode e você já estará no meio do caminho. — Theodore Roosevelt',
  'A disciplina é a ponte entre metas e realizações. — Jim Rohn',
  'Grandes coisas nunca vêm de zonas de conforto. — Autor desconhecido',
];

export const EMPTY_EMBED = {
  title: '',
  description: '',
  color: '#5865F2',
  image: '',
  thumbnail: '',
  footer: '',
  author: { name: '', iconUrl: '' },
  fields: [],
};

export function normalizeEmbed(value) {
  const embed = value && typeof value === 'object' ? value : {};
  return {
    title: embed.title || '',
    description: embed.description || '',
    color: embed.color || '#5865F2',
    image: embed.image || '',
    thumbnail: embed.thumbnail || '',
    footer: typeof embed.footer === 'string' ? embed.footer : embed.footer?.text || '',
    author:
      typeof embed.author === 'string'
        ? { name: embed.author, iconUrl: '' }
        : {
            name: embed.author?.name || '',
            iconUrl: embed.author?.iconUrl || embed.author?.icon_url || '',
          },
    fields: Array.isArray(embed.fields)
      ? embed.fields.map((field) => ({
          name: field?.name || '',
          value: field?.value || '',
          inline: Boolean(field?.inline),
        }))
      : [],
  };
}

export function embedHasContent(value) {
  const embed = normalizeEmbed(value);
  return Boolean(
    embed.title.trim()
      || embed.description.trim()
      || embed.image.trim()
      || embed.thumbnail.trim()
      || embed.author.name.trim()
      || embed.fields.some((field) => field.name.trim() && field.value.trim()),
  );
}

/**
 * Remove campos vazios antes de enviar ao backend (o backend valida o embed).
 */
export function compactEmbed(value) {
  const embed = normalizeEmbed(value);
  const output = { color: embed.color || '#5865F2' };

  if (embed.title.trim()) output.title = embed.title.trim();
  if (embed.description.trim()) output.description = embed.description;
  if (embed.image.trim()) output.image = embed.image.trim();
  if (embed.thumbnail.trim()) output.thumbnail = embed.thumbnail.trim();
  if (embed.footer.trim()) output.footer = embed.footer.trim();
  if (embed.author.name.trim()) {
    output.author = { name: embed.author.name.trim() };
    if (embed.author.iconUrl.trim()) output.author.iconUrl = embed.author.iconUrl.trim();
  }

  const fields = embed.fields
    .filter((field) => field.name.trim() && field.value.trim())
    .map((field) => ({
      name: field.name.trim(),
      value: field.value.trim(),
      inline: Boolean(field.inline),
    }));
  if (fields.length > 0) output.fields = fields;

  return output;
}
