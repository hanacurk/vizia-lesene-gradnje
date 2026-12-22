/* Project library. The heaviest photos are resized copies in assets/photos; the rest are still served from the client's
   current site until they are moved to the new host. */
window.VIZIA_IMG = 'https://www.lesenegradnje.si/lesenegradnje/';

window.VIZIA_PROJECTS = [
  {
    id: 'dolenjske-toplice',
    title: 'Hiša Dolenjske Toplice',
    category: 'hise',
    type: 'Masivna gradnja (CLT)',
    place: 'Dolenjske Toplice',
    summary: 'Od modela v računalniku in prve stene na žerjavu do hiše pod streho.',
    cover: 0, shape: [34, 62, 26], model: true, /* one of the images is the computer model, not a photo */
    /* The build in order. photos: indexes into the list below; the first three are shown, the rest open in the viewer.
       big: the first original is large enough (1600 px) for a feature tile. */
    stages: [
      { title: 'V računalniku', text: 'Hiša je bila najprej model. Vsak kos ima svoje mesto, še preden je odrezan.', photos: [27], model: true },
      { title: 'Stene z žerjava', text: 'Razrezane plošče pridejo s tovornjakom in gredo naravnost na svoje mesto.', photos: [8, 22, 17, 9, 19, 23, 18, 21] },
      { title: 'Slemenska lega', text: 'Najdaljši kos v hiši. Dvigne ga žerjav, namestijo ga ljudje.', photos: [11, 3, 20, 10, 12] },
      { title: 'Sobe brez stropa', text: 'Prostori so že tu, nad njimi pa je še nebo.', photos: [4, 16, 13, 5, 6, 14, 15] },
      { title: 'Ostrešje', text: 'Špirovci in prva folija čez njih.', photos: [0, 24, 7], big: true },
      { title: 'Pod streho', text: 'Zunanjost je zaprta, delo se preseli noter.', photos: [25, 2, 26, 1], big: true }
    ],
    photos: [
      'viber_image_2023-08-26_11-40-50-475-289f21ad33412321.jpg',
      '26cf7dc5-41c8-40c5-8def-92e9a9d5887d_720-a6d9d580a243c00c.jpg',
      'bbe367ce-1fbc-4ce3-978e-1a989c69d012_720-512a19628934ad21.jpg',
      '9d41115e-2ccf-43d8-92f4-61870aefbd1c_720-94a87406d29009de.jpg',
      'c377bc8e-2de9-49df-957e-6cf4ed1a8f1d_720-f0146c993aff16d5.jpg',
      'c24da8e3-018e-4acc-8fe1-e25515eb1ff5_720-cec557c594e847be.jpg',
      'c930e9e9-e376-4691-ae23-12e59f1b07fe_720-03240839f8ef6423.jpg',
      'viber_image_2023-08-26_11-40-50-299-137b265de76d0e44.jpg',
      '22f16c32-b263-4871-bf4e-891c21db0da2_720-feef02d729a92798.jpg',
      'a470b87f-fd78-44c1-9252-640abd2931e8_720-4762459adc29bc06.jpg',
      'c65bd567-d415-41fc-9517-fb57bb3ddf71_720-4399eed88807e077.jpg',
      '980e1c77-aee6-4216-80fe-a8e20f0dbf6c_720-e86a3ff9f01b5ab8.jpg',
      'c7b16474-e0c4-44cb-b669-8564c5d88aed_720-688693e003ad60db.jpg',
      '4ab8aeda-3218-4be4-96dc-7d6053ee4216_720-45e7c87fc8d1aa1b.jpg',
      'fa13745e-c3ae-40cb-8afa-8624599bc806_720-e94a704d6f1339e5.jpg',
      'fe27bb55-0d9e-4705-b8ba-60f467620372_720-60214c8b8ceeef8f.jpg',
      '0cfccc6b-90d1-4693-9d4e-bc573f209047_720-046548cc313eb141.jpg',
      '4925a765-77d1-4a3b-a355-c0d7e3a1e590_720-88bd270bc4923ced.jpg',
      '83cc0243-6212-4dd3-badf-30977fcc1f40_720-fbd6c582b31f2b85.jpg',
      '9909aafd-6e38-48f8-bea2-f6d6ae2e40aa_720-4c538c1e41f26d84.jpg',
      'f5c5871f-db8c-4ac4-80ce-45b66a5ce19f_720-07485af10519d00a.jpg',
      'e9026635-5ce2-47a8-be5c-bc4c3652d170_720-e0ad36b14696a676.jpg',
      '9df08f25-a128-4f67-b2a0-77793acdfef1_720-41079981570e3273.jpg',
      '4ece6458-5ecf-49fa-ae98-42988a376fc3_720-f17c90e120b69ea0.jpg',
      'viber_image_2023-08-26_11-40-50-210-8a60c5ce41c4a779.jpg',
      'viber_image_2023-08-26_11-57-23-793-287d5a7863980ae0.jpg',
      'viber_image_2023-08-26_11-57-10-987-a0fe3e69b5a7ad58.jpg',
      'assets/photos/dolenjske-model.webp'
    ]
  },
  {
    id: 'hisa-grosuplje',
    title: 'Hiša Grosuplje',
    category: 'hise',
    type: 'Lesena hiša',
    place: 'Grosuplje',
    summary: 'Hiša z dvema krakoma in strešnimi okni.',
    cover: 0, shape: [30, 50, 30], layout: 'wide',
    photos: ['viber_image_2024-03-29_17-19-06-568.jpg']
  },
  {
    id: 'prizidek',
    title: 'Prizidek',
    category: 'prenove',
    type: 'Prizidek in ostrešje',
    place: '',
    summary: 'Lesen prizidek ob obstoječi hiši, pred fasado in po njej.',
    cover: 1, shape: [18, 30, 44], layout: 'pair', captions: ['Pred fasado', 'S fasado'],
    photos: ['assets/photos/prizidek-pred-fasado.webp', 'assets/photos/prizidek-s-fasado.webp']
  },
  {
    id: 'prej-potem',
    title: 'Prej in potem',
    category: 'prenove',
    type: 'Celovita prenova',
    place: '',
    summary: 'Podstrešje in kuhinja. Povlecite po sliki in primerjajte.',
    cover: 3, shape: [24, 50, 24], layout: 'compare',
    photos: ['podstresje-prej', 'podstresje-potem', 'kuhinja-prej', 'kuhinja-potem'].map(function (n) { return 'assets/photos/' + n + '.webp'; })
  },
  {
    id: 'kopalnice',
    title: 'Kopalnice',
    category: 'prenove',
    type: 'Notranja ureditev',
    place: '',
    summary: 'Od napeljav v steni do zadnje ploščice na njej.',
    cover: 1, shape: [38, 72, 20], layout: 'rows', rows: [[0, 1, 2]], ratios: [1.333, 0.75, 0.75],
    photos: [
      'IMG-7d348c214c59a875ade0cca4a3e5f9d1-V.jpg',
      'IMG-a32629e1196403aa39f86b3daffd16eb-V.jpg',
      'IMG-b49f0ea02df405cf77bf0fa079a5216a-V.jpg'
    ]
  },
  {
    id: 'suhomontazni-sistemi',
    folder: 'suhomonta%C5%BEni-sistemi',
    title: 'Suhomontažni sistemi',
    category: 'suhomontaza',
    type: 'Stene, stropi, mansarde',
    place: '',
    summary: 'Predelne stene, spuščeni stropi in obloge mansard v suhi gradnji.',
    cover: 0, shape: [24, 100, 0], layout: 'rows', rows: [[0, 1, 2], [3, 4]], ratios: [0.75, 1.333, 1.333, 1.333, 1.333],
    photos: [
      'IMG-5a98c11bdafbd56e503d414642f17cac-V.jpg',
      'IMG-abd0b3383702b4c65f9c3dc4f90d198c-V.jpg',
      'IMG-b00bd70e4d9d9895709e451a58906673-V.jpg',
      'IMG-d359c774489e661d3dc72e9766cad1cf-V.jpg',
      'IMG-d52d7e382d2ca4bce5b2bd1ca553f08e-V.jpg'
    ]
  }
];

window.viziaPhoto = function (project, file) {
  if (file.indexOf('assets/') === 0) return file; /* resized copies kept in this project */
  return window.VIZIA_IMG + (project.folder || project.id) + '/' + file;
};
