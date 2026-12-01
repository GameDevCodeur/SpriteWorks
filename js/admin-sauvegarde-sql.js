/* SpriteWorks — transforme une sauvegarde JSON (sw_admin_export) en script SQL de restauration.
   Utilisé par admin.html ; fonctionne aussi sous Node (tests). */
(function (root) {
  'use strict';

  function ident(name) { return '"' + String(name).replace(/"/g, '""') + '"'; }

  // Délimiteur $tag$…$tag$ absent du texte (évite tout problème d'apostrophes).
  function dollarQuote(text) {
    var tag;
    do { tag = '$sw' + Math.random().toString(36).slice(2, 10) + '$'; } while (text.indexOf(tag) !== -1);
    return tag + text + tag;
  }

  function toSql(backup) {
    if (!backup || backup.format !== 'spriteworks-backup' || !Array.isArray(backup.tables)) {
      throw new Error('Ce fichier n’est pas une sauvegarde SpriteWorks.');
    }
    var out = [];
    var withRows = backup.tables.filter(function (t) { return t.rows && t.rows.length; });
    out.push(
      '-- SpriteWorks — script de restauration des données',
      '-- Sauvegarde du ' + backup.generated_at + ' (' + backup.row_count + ' lignes, ' + backup.tables.length + ' tables)',
      '--',
      '-- À exécuter dans Supabase > SQL Editor, sur une base qui a déjà la structure',
      '-- (migrations de supabase/migrations/ exécutées).',
      '-- • Les lignes déjà présentes (même clé) sont conservées telles quelles : rien n’est écrasé.',
      '-- • Les comptes (auth.users) ne sont pas recréés par ce script : les lignes liées à un',
      '--   compte qui n’existe plus provoqueront une erreur de clé étrangère, et rien ne sera modifié.',
      '-- • Tout se fait dans une transaction : en cas d’erreur, la base reste inchangée.',
      '',
      'begin;',
      ''
    );
    withRows.forEach(function (t) {
      var json = JSON.stringify(t.rows);
      out.push(
        '-- ' + t.name + ' : ' + t.rows.length + ' ligne(s)',
        'insert into public.' + ident(t.name),
        'select * from jsonb_populate_recordset(null::public.' + ident(t.name) + ', ' + dollarQuote(json) + '::jsonb)',
        'on conflict do nothing;',
        ''
      );
    });
    out.push('commit;', '');
    out.push('-- Contrôle : nombre de lignes par table après restauration');
    out.push('-- (valeurs de la sauvegarde : ' + backup.tables.map(function (t) { return t.name + ' = ' + t.row_count; }).join(', ') + ')');
    return out.join('\n');
  }

  var api = { toSql: toSql };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SWBackupSql = api;
})(typeof window !== 'undefined' ? window : this);
