// Transcrição das seções de competências e setores do relatório preliminar.
export const sectors = [
  {
    "id": "financas",
    "name": "Finanças",
    "entries": [
      {
        "name": "Engenharia e análise de dados",
        "context": "Big data, analytics, pipelines",
        "priority": "Alta"
      },
      {
        "name": "Arquitetura de nuvem",
        "context": "AWS, Azure, GCP — setor cloud-first",
        "priority": "Alta"
      },
      {
        "name": "Segurança da informação",
        "context": "Prevenção a fraudes, compliance",
        "priority": "Alta"
      },
      {
        "name": "Desenvolvimento full-stack",
        "context": "Produtos e plataformas digitais",
        "priority": "Alta"
      },
      {
        "name": "Gestão de produto com base tech",
        "context": "PMs com forte base tecnológica",
        "priority": "Crescente"
      }
    ]
  },
  {
    "id": "varejo",
    "name": "Varejo",
    "entries": [
      {
        "name": "Desenvolvimento de software",
        "context": "Plataformas e-commerce, apps, PDV",
        "priority": "Alta"
      },
      {
        "name": "Engenharia e análise de dados",
        "context": "CRM inteligente, personalização",
        "priority": "Alta"
      },
      {
        "name": "Automação de marketing",
        "context": "Omnichannel, jornadas automáticas",
        "priority": "Média"
      },
      {
        "name": "Integração de sistemas",
        "context": "ERP, marketplace, logística",
        "priority": "Alta"
      },
      {
        "name": "Infraestrutura e cloud",
        "context": "Escalabilidade para sazonalidade",
        "priority": "Crescente"
      }
    ]
  },
  {
    "id": "saude",
    "name": "Saúde",
    "entries": [
      {
        "name": "Engenharia e governança de dados",
        "context": "Prontuário eletrônico, interoperabilidade",
        "priority": "Alta"
      },
      {
        "name": "Segurança da informação",
        "context": "Dados clínicos sensíveis, LGPD",
        "priority": "Alta"
      },
      {
        "name": "Desenvolvimento de sistemas clínicos",
        "context": "Telemedicina, apps de saúde",
        "priority": "Alta"
      },
      {
        "name": "Análise de dados clínicos",
        "context": "IA em diagnóstico e gestão hospitalar",
        "priority": "Crescente"
      },
      {
        "name": "Arquitetura de nuvem",
        "context": "Disponibilidade e escalabilidade",
        "priority": "Média"
      }
    ]
  },
  {
    "id": "industria",
    "name": "Indústria",
    "entries": [
      {
        "name": "Engenharia de dados",
        "context": "Sensores, IoT industrial, chão de fábrica",
        "priority": "Alta"
      },
      {
        "name": "Integração OT/IT",
        "context": "Sistemas industriais e digitais",
        "priority": "Alta"
      },
      {
        "name": "Segurança em tecnologia operacional",
        "context": "Ambientes críticos de produção",
        "priority": "Alta"
      },
      {
        "name": "Manufatura avançada",
        "context": "Robótica, automação",
        "priority": "Crescente"
      },
      {
        "name": "IA aplicada à produção",
        "context": "Manutenção preditiva, otimização",
        "priority": "Crescente"
      }
    ]
  },
  {
    "id": "logistica",
    "name": "Logística",
    "entries": [
      {
        "name": "Otimização de rotas e modelagem",
        "context": "Last-mile, forecast de demanda",
        "priority": "Alta"
      },
      {
        "name": "Visão computacional",
        "context": "Automação de centros de distribuição",
        "priority": "Alta"
      },
      {
        "name": "IoT veicular",
        "context": "Rastreamento, telemetria de frota",
        "priority": "Média"
      },
      {
        "name": "Automação de CD",
        "context": "WMS, robótica, picking automatizado",
        "priority": "Crescente"
      },
      {
        "name": "Engenharia de dados operacionais",
        "context": "Grandes volumes em escala",
        "priority": "Alta"
      }
    ]
  },
  {
    "id": "agro",
    "name": "Agronegócio",
    "entries": [
      {
        "name": "Ciência de dados e IA agrícola",
        "context": "Predição climática, produtividade",
        "priority": "Alta"
      },
      {
        "name": "IoT e sensoriamento remoto",
        "context": "Sensores, drones, satélites",
        "priority": "Alta"
      },
      {
        "name": "Automação de colheita",
        "context": "Robótica, guiamento autônomo",
        "priority": "Crescente"
      },
      {
        "name": "Engenharia de dados de campo",
        "context": "Pipelines em escala",
        "priority": "Alta"
      },
      {
        "name": "Perfis híbridos tech + campo",
        "context": "Engenharia + agronomia",
        "priority": "Alta"
      }
    ]
  },
  {
    "id": "educacao",
    "name": "Educação",
    "entries": [
      {
        "name": "Desenvolvimento de plataformas digitais",
        "context": "LMS, apps de ensino, UX do aluno",
        "priority": "Alta"
      },
      {
        "name": "Analytics educacional",
        "context": "Learning analytics, personalização",
        "priority": "Alta"
      },
      {
        "name": "Arquitetura de nuvem",
        "context": "Escalabilidade em picos de acesso",
        "priority": "Média"
      },
      {
        "name": "Segurança da informação",
        "context": "Dados de menores, LGPD",
        "priority": "Alta"
      },
      {
        "name": "Gestão de produto digital",
        "context": "UX focado em engajamento",
        "priority": "Crescente"
      }
    ]
  },
  {
    "id": "publico",
    "name": "Setor público",
    "entries": [
      {
        "name": "Arquitetura e engenharia de sistemas",
        "context": "Modernização de legados críticos",
        "priority": "Alta"
      },
      {
        "name": "Segurança da informação",
        "context": "Infraestrutura crítica nacional",
        "priority": "Alta"
      },
      {
        "name": "Transformação digital de serviços",
        "context": "Gov.br, serviços ao cidadão",
        "priority": "Alta"
      },
      {
        "name": "Análise de dados e transparência",
        "context": "Dados abertos, indicadores",
        "priority": "Crescente"
      },
      {
        "name": "Gestão de projetos tech",
        "context": "Contratos complexos, compliance",
        "priority": "Alta"
      }
    ]
  }
];
export const softMarket = [
  {
    "n": "Comunicação",
    "p": 21
  },
  {
    "n": "Criatividade",
    "p": 17.8
  },
  {
    "n": "Organização",
    "p": 15.1
  },
  {
    "n": "Trabalho em equipe",
    "p": 11.4
  },
  {
    "n": "Liderança",
    "p": 7.6
  },
  {
    "n": "Resolução de problemas",
    "p": 6.6
  },
  {
    "n": "Proatividade",
    "p": 6.1
  },
  {
    "n": "Pensamento analítico",
    "p": 5.8
  },
  {
    "n": "Autonomia",
    "p": 4.6
  },
  {
    "n": "Adaptabilidade",
    "p": 3.9
  }
];

export const hardMarket = {
  Conceitos: [['Metodologias Ágeis','4.800'],['CI/CD','4.000'],['Cloud','3.700'],['API','3.200'],['Machine Learning','2.200']],
  Sistemas: [['AWS','5.380'],['Azure','4.370'],['Linux','3.980'],['Windows','2.090'],['GCP','2.080']],
  Linguagens: [['Python','4.800'],['SQL','4.300'],['JavaScript','3.500'],['Java','2.600'],['Go','1.300']],
  Ferramentas: [['Git','2.482'],['Office 365','1.789'],['Excel','1.300+'],['Power BI',null],['Docker',null]],
};

export const englishLevels = [['Júnior',6.6],['Pleno/Sênior',8.7],['Liderança',7.7]];
export const aiSalary = [
  ['Até R$ 2 mil',1.9,.3],
  ['R$ 2–5 mil',67.6,50.8],
  ['R$ 5–10 mil',22.5,32.7],
  ['R$ 10–30 mil',6,12.8],
  ['Acima de R$ 30 mil',2.1,3.4],
];


// Relatório técnico V3, seção 3.11. Participação dentro de cada área na rodada de julho de 2026.
export const aiByArea2026 = {dev:22.4, infra:15.2, dados:50.8, projetos:23.1, testes:12.9, seg:18.9, auto:18.9};
