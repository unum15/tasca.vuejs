// The ids to send for linked records (a property's contacts, a contact's properties,
// a task's contacts). The API gives objects and takes ids. The forms put the ids back
// on the record they were given, so a form opened again on it finds ids already; a
// record that isn't saved yet has no id and can't be linked.
export function linkedIds(records) {
  return (records || [])
    .map((r) => (r && typeof r === 'object' ? r.id : r))
    .filter((id) => id !== null && id !== undefined && id !== '');
}
