-- Seed para um projeto Supabase NOVO (aplicar só com autorização do proprietário).
-- Não contém jogadores: esses dados vêm apenas do jogo (sincronização da etapa 5).

-- Temporada 1, copiada de PassConfig.luau (T1).
insert into public.seasons (id, name, subtitle, starts_at, ends_at, status)
values ('T1', 'Temporada 1', 'Tempestade', '2026-11-30T00:00:00Z', '2027-02-01T00:00:00Z', 'active')
on conflict (id) do nothing;

-- As 4 atualizações iniciais entram como RASCUNHO: o proprietário revisa e publica pelo /admin.
insert into public.updates (slug, title, summary, body, tag, status) values
('mapa-estacao', 'Novo mapa: Estação',
 'Um mapa novo para o modo Bomba, com iluminação, minimapa e trilha sonora próprios.',
 E'A Estação entra na rotação do modo Bomba. O mapa tem iluminação própria, minimapa e foto aérea na tela de carregamento.\n\nTambém ganhou decais no estilo HQ, com grafites e marcas no chão, e uma faixa de música exclusiva.',
 'Mapa', 'draft'),
('revolver-e-dmr', 'Revólver e DMR chegam ao arsenal',
 'Duas armas novas, com loja, economia, sons, coleção e missões.',
 E'O Revólver chega como nova arma secundária comprável, e o DMR também entra no arsenal.\n\nAs duas armas já estão na loja da rodada, na coleção e nas missões, e os bots também sabem usá-las.',
 'Armas', 'draft'),
('missoes-diarias-e-semanais', 'Mais missões diárias e semanais',
 'O banco de missões cresceu, e completar as três diárias agora dá bônus e conta sequência.',
 E'Agora são 19 missões diárias e 15 semanais possíveis, com objetivos por arma, rodadas por lado, granada de flash, dano e MVP.\n\nCompletar as três missões do dia dá um bônus e soma na sequência de dias. Um dia de folga não quebra a sequência.',
 'Sistema', 'draft'),
('temporada-1-tempestade', 'Temporada 1: Tempestade',
 'A primeira temporada do passe começa e vai até 1º de fevereiro de 2027.',
 E'A Temporada 1, Tempestade, tem 30 níveis de passe. Todo XP ganho em partidas também avança o passe.\n\nA temporada termina em 1º de fevereiro de 2027.',
 'Temporada', 'draft')
on conflict (slug) do nothing;
