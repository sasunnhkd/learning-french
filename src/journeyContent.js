export const missionTurns = [
  {
    title:'Ouvrir la négociation',
    goal:'Demandez un aménagement sans l’imposer.',
    focus:'Demande polie au conditionnel',
    hint:'Au conditionnel, une question peut laisser à votre interlocutrice la possibilité de discuter.',
    options: [
      {
        text:'Serait-il possible de vous transmettre une première version vendredi, puis le dossier complet lundi ?',
        grammar: true,
        suitable: true,
        reply: 'Oui, nous pouvons envisager une première version vendredi. Mais ce délai reste très court.',
        explanation: '« Serait-il possible… ? » formule une demande polie au conditionnel et propose un calendrier concret.',
      },
      {
        text:'Il faut que vous acceptiez une première version vendredi et le dossier complet lundi.',
        grammar: true,
        suitable: false,
        reply: 'Je peux examiner votre proposition, mais je ne peux pas accepter un calendrier imposé.',
        explanation: '« Il faut que vous acceptiez » est grammaticalement correct. La formulation impose cependant une obligation, au lieu d’ouvrir la négociation.',
      },
      {
        text:'Si vous accepteriez une première version vendredi, nous pourrions finaliser le dossier lundi.',
        grammar: false,
        suitable: true,
        reply: 'Je comprends le calendrier proposé. Pouvez-vous préciser ce qui rend le délai difficile ?',
        explanation: 'Pour cette hypothèse, on dit « Si vous acceptiez…, nous pourrions… ». Après « si », l’imparfait remplace ici le conditionnel.',
      },
    ],
  },
  {
    title:'Reconnaître la difficulté',
    goal:'Reconnaissez la contrainte tout en maintenant une solution.',
    focus:'Concession avec bien que',
    hint:'La concession reconnaît une difficulté sans annuler ce qui suit. Quelle forme vient après « bien que » ?',
    options: [
      {
        text:'Bien que le délai soit court, nous pouvons vous livrer une première version fiable vendredi.',
        grammar: true,
        suitable: true,
        reply: 'Cela me rassure. Que proposez-vous pour que nous puissions valider le dossier complet lundi ?',
        explanation: '« Bien que » appelle ici le subjonctif : « soit ». La phrase reconnaît la contrainte tout en proposant une solution.',
      },
      {
        text:'Bien que le délai est court, nous pouvons vous livrer une première version fiable vendredi.',
        grammar: false,
        suitable: true,
        reply: 'Une première version fiable vendredi nous aiderait. Comment organiser la validation pour lundi ?',
        explanation: 'Le lien est concessif : « Bien que le délai soit court ». « Est » est à l’indicatif et ne convient pas après « bien que ».',
      },
      {
        text:'Puisque le délai est court, nous ne vous livrerons rien vendredi.',
        grammar: true,
        suitable: false,
        reply: 'Sans rien recevoir vendredi, nous serons bloqués. Pouvez-vous proposer un compromis ?',
        explanation: '« Puisque le délai est court » est grammaticalement correct. Mais la réponse retire la livraison de vendredi et ne propose pas le compromis demandé.',
      },
    ],
  },
  {
    title:'Proposer un accord',
    goal:'Liez une condition à une solution concrète.',
    focus:'Si + imparfait → conditionnel',
    hint:'Dans cette hypothèse : si + imparfait pour la condition, puis conditionnel pour la conséquence.',
    options: [
      {
        text:'Si vous validiez le plan aujourd’hui, nous pourrions vous envoyer une première version vendredi, puis finaliser lundi.',
        grammar: true,
        suitable: true,
        reply: 'D’accord. Envoyez-moi le plan aujourd’hui : je le validerai pour que nous avancions selon ce calendrier.',
        explanation: '« Si vous validiez » pose la condition à l’imparfait ; « nous pourrions » exprime la conséquence au conditionnel.',
      },
      {
        text:'Si vous valideriez le plan aujourd’hui, nous pourrions vous envoyer une première version vendredi, puis finaliser lundi.',
        grammar: false,
        suitable: true,
        reply: 'Le calendrier me convient sur le principe. Envoyez-moi le plan aujourd’hui pour que je le confirme.',
        explanation: 'Le calendrier est clair, mais on dit « Si vous validiez…, nous pourrions… ». Le conditionnel ne convient pas dans cette proposition introduite par « si ».',
      },
      {
        text:'Validez le plan aujourd’hui. Nous vous enverrons une première version vendredi et le dossier complet lundi.',
        grammar: true,
        suitable: false,
        reply: 'Le calendrier est possible. Je préfère toutefois que nous convenions ensemble de la validation plutôt que de recevoir une consigne.',
        explanation: 'La grammaire et le calendrier sont corrects. L’impératif « Validez » peut sembler directif : le conditionnel aiderait à négocier sans imposer.',
      },
    ],
  },
 ];

export const triggers = [
  {
    rule: "concession",
    phrases: ["Bien que", "le délai", "court"],
    ending: "nous pouvons livrer une première version.",
    forms: ["soit", "est", "sera"],
    answer: 0,
    explanation: "« Bien que » introduit une concession et appelle le subjonctif : « soit ». On reconnaît la difficulté, sans renoncer à agir.",
  },
  {
    rule: "cause",
    phrases: ["Parce que", "le délai", "court"],
    ending: "nous proposons une première version.",
    forms: ["soit", "est", "serait"],
    answer: 1,
    explanation: "« Parce que » présente ici la cause comme un fait : on utilise l’indicatif, « est ».",
  },
];

export const reviewTopics = {
  concession: {
    title: "La concession au subjonctif",
    lesson: "opposition-concession",
    prompt: "Bien que cette solution … imparfaite, elle nous laisse le temps de vérifier les chiffres.",
    options: ["est", "soit", "serait"],
    answer: 1,
    explanation: "« Bien que » introduit la concession : le subjonctif « soit » convient ici.",
  },
  cause: {
    title: "La cause à l’indicatif",
    lesson: "cause-consequence",
    prompt: "Parce que cette solution … fiable, nous pouvons la proposer à la cliente.",
    options: ["soit", "serait", "est"],
    answer: 2,
    explanation: "Cette cause est présentée comme un fait : « parce que cette solution est fiable ».",
  },
  hypothesis: {
    title: "Une condition et sa conséquence",
    lesson: "hypothese",
    prompt: "Si nous … une journée de plus, nous pourrions vérifier tous les chiffres.",
    options: ["avions", "aurions", "aurons"],
    answer: 0,
    explanation: "« Si nous avions » à l’imparfait introduit la condition ; « nous pourrions » exprime la conséquence au conditionnel.",
  },
  request: {
    title: "Négocier sans imposer",
    lesson: "conditionnel",
    prompt: "Quelle formulation laisse le plus de place à la négociation ?",
    options: [
      "Vous devez nous donner une journée de plus.",
      "Pourriez-vous nous accorder une journée de plus ?",
      "Donnez-nous une journée de plus.",
    ],
    answer: 1,
    explanation: "Les trois phrases sont grammaticalement possibles. La question au conditionnel laisse le plus de place à la discussion.",
  },
};

export const lessonActivities = {
  "subjonctif-present": "reperer",
  "opposition-concession": "reperer",
  "cause-consequence": "reperer",
  conditionnel: "mission",
  hypothese: "mission",
};
