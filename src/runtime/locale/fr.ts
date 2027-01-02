import type { Messages } from '../types/locale'
import { defineLocale } from '../composables/defineLocale'

export default defineLocale<Messages>({
  name: 'Français',
  code: 'fr',
  locale: 'fr',
  messages: {
    alert: {
      close: 'Fermer'
    },
    authForm: {
      hidePassword: 'Masquer le mot de passe',
      separator: 'ou',
      showPassword: 'Afficher le mot de passe',
      submit: 'Continuer'
    },
    banner: {
      close: 'Fermer'
    },
    calendar: {
      label: 'Date de l\'événement',
      monthPicker: 'Sélecteur de mois',
      nextMonth: 'Mois suivant',
      nextYear: 'Année suivante',
      prevMonth: 'Mois précédent',
      prevYear: 'Année précédente',
      yearPicker: 'Sélecteur d\'année'
    },
    carousel: {
      roledescription: 'carrousel',
      slide: 'diapositive',
      slideLabel: '{slide} sur {total}',
      dots: 'Sélectionner la diapositive à afficher',
      goto: 'Aller à {slide}',
      next: 'Suivant',
      prev: 'Précédent'
    },
    chatAttachment: {
      uploading: 'Envoi en cours',
      error: 'Échec de l\'envoi'
    },
    chatMessages: {
      autoScroll: 'Défiler vers le bas'
    },
    chatPrompt: {
      placeholder: 'Saisissez votre message ici…',
      queue: 'Messages en attente',
      sendNow: 'Envoyer maintenant',
      edit: 'Modifier',
      remove: 'Retirer'
    },
    chatPromptSubmit: {
      label: 'Envoyer',
      reload: 'Réessayer',
      stop: 'Arrêter la génération'
    },
    colorMode: {
      dark: 'Sombre',
      light: 'Clair',
      switchToDark: 'Passer en mode sombre',
      switchToLight: 'Passer en mode clair',
      system: 'Système'
    },
    commandPalette: {
      back: 'Retour',
      close: 'Fermer',
      noData: 'Aucune donnée',
      noMatch: 'Aucun résultat trouvé',
      placeholder: 'Entrez une commande ou recherchez…',
      results: 'Résultats'
    },
    contentSearch: {
      links: 'Résultats',
      search: 'Résultats',
      theme: 'Thème'
    },
    contentSearchButton: {
      label: 'Rechercher…'
    },
    contentToc: {
      title: 'Sur cette page'
    },
    dateTimePicker: {
      backToDate: 'Retour à la date',
      openPicker: 'Ouvrir le sélecteur',
      hours: 'Heures',
      minutes: 'Minutes',
      presets: {
        today: 'Aujourd\'hui',
        tomorrow: 'Demain',
        endOfWeek: 'Fin de la semaine',
        inAWeek: 'Dans une semaine',
        endOfMonth: 'Fin du mois'
      }
    },
    dropdownMenu: {
      noMatch: 'Aucune donnée correspondante',
      search: 'Rechercher…'
    },
    dashboardSearch: {
      theme: 'Thème'
    },
    dashboardSearchButton: {
      label: 'Rechercher…'
    },
    dashboardSidebarCollapse: {
      collapse: 'Réduire la barre latérale',
      expand: 'Développer la barre latérale'
    },
    dashboardSidebarToggle: {
      close: 'Fermer la barre latérale',
      open: 'Ouvrir la barre latérale'
    },
    error: {
      clear: 'Réessayer'
    },
    fileUpload: {
      removeFile: 'Supprimer {filename}'
    },
    header: {
      close: 'Fermer le menu',
      open: 'Ouvrir le menu'
    },
    inputMenu: {
      create: 'Créer "{label}"',
      noData: 'Aucune donnée',
      noMatch: 'Aucun résultat trouvé',
      trigger: 'Afficher les options'
    },
    inputNumber: {
      decrement: 'Décrémenter',
      increment: 'Incrémenter',
      roledescription: 'champ numérique'
    },
    listbox: {
      noData: 'Aucune donnée',
      noMatch: 'Aucune donnée correspondante',
      search: 'Rechercher…'
    },
    modal: {
      close: 'Fermer'
    },
    drawer: {
      close: 'Fermer'
    },
    editorEmojiMenu: {
      label: 'Émojis'
    },
    editorMentionMenu: {
      label: 'Mentions'
    },
    editorSuggestionMenu: {
      label: 'Suggestions'
    },
    pagination: {
      first: 'Première page',
      label: 'pagination',
      last: 'Dernière page',
      next: 'Page suivante',
      page: 'Page {page}',
      prev: 'Page précédente'
    },
    pricingTable: {
      caption: 'Comparaison des forfaits'
    },
    prose: {
      codeCollapse: {
        closeText: 'Masquer',
        label: '{text} {name}',
        name: 'le code',
        openText: 'Afficher'
      },
      collapsible: {
        closeText: 'Masquer',
        label: '{text} {name}',
        name: 'les propriétés',
        openText: 'Afficher'
      },
      pre: {
        copy: 'Copier le code dans le presse-papier',
        copied: 'Copié'
      },
      prompt: {
        copy: 'Copier le prompt',
        copied: 'Copié',
        openIn: 'Ouvrir dans {name}'
      }
    },
    chatApproval: {
      approve: 'Approuver',
      reject: 'Refuser',
      approved: 'Approuvé',
      rejected: 'Refusé',
      expired: 'Temps écoulé',
      invalid: 'Vérification requise',
      pending: 'En attente',
      running: 'En cours',
      success: 'Terminé',
      error: 'Échec',
      before: 'Avant',
      after: 'Après'
    },
    chatFindBar: {
      search: 'Rechercher dans la conversation',
      previous: 'Résultat précédent',
      next: 'Résultat suivant',
      close: 'Fermer la recherche',
      noMatches: 'Aucun résultat'
    },
    copyButton: {
      copy: 'Copier',
      copied: 'Copié',
      error: 'Échec de la copie',
      unavailable: 'Presse-papiers indisponible'
    },
    chatAsk: {
      custom: 'Autre réponse',
      send: 'Répondre',
      skip: 'Passer',
      skipped: 'Ignoré',
      answered: 'Réponse envoyée',
      expired: 'Temps écoulé'
    },
    chatTurn: {
      pending: 'En attente de réponse',
      running: 'En cours',
      completed: 'Terminé',
      stopped: 'Arrêté',
      error: 'Erreur',
      tools: 'Outils : {count}'
    },
    chatReasoning: {
      thinking: 'Réfléchit…',
      thought: 'Réflexion terminée',
      thoughtFor: 'Réflexion a pris {duration}'
    },
    sidebar: {
      close: 'Fermer',
      toggle: 'Basculer'
    },
    selectMenu: {
      clear: 'Effacer la sélection (Delete)',
      create: 'Créer "{label}"',
      noData: 'Aucune donnée',
      noMatch: 'Aucun résultat trouvé',
      search: 'Rechercher…'
    },
    slideover: {
      close: 'Fermer'
    },
    table: {
      noData: 'Aucune donnée'
    },
    toast: {
      close: 'Fermer'
    },
    sidebarLayout: {
      open: 'Ouvrir la navigation',
      close: 'Fermer la navigation',
      slideoverTitle: 'Navigation',
      slideoverDescription: 'Navigation du contenu'
    },
    breadcrumb: {
      label: 'fil d\'Ariane'
    },
    inputDate: {
      day: 'jour',
      dayPeriod: 'AM/PM',
      empty: 'Vide',
      era: 'ère',
      hour: 'heure',
      minute: 'minute',
      month: 'mois',
      second: 'seconde',
      timeZoneName: 'fuseau horaire',
      year: 'année'
    },
    inputRating: {
      rate: 'Noter {value} sur {length}'
    },
    inputTime: {
      dayPeriod: 'AM/PM',
      hour: 'heure',
      minute: 'minute',
      second: 'seconde',
      timeZoneName: 'fuseau horaire'
    },
    pinInput: {
      input: 'code PIN, caractère {index} sur {length}'
    },
    skeleton: {
      label: 'chargement'
    },
    range: {
      max: 'Maximum',
      min: 'Minimum',
      thumb: 'Curseur',
      value: 'Valeur {index} sur {total}'
    },
    stepper: {
      announcement: 'Étape {step} sur {total}',
      label: 'progression'
    },
    toaster: {
      label: 'Notification',
      viewport: 'Notifications ({hotkey})'
    }
  }
})
