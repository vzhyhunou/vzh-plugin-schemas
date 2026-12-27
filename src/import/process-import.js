const SCHEMA = 'schema';

export async function processImport(importService, schemasService, logger) {
  logger.log('Import [1/4]');
  await importService.resources(
    (resource, name) => resource === SCHEMA && name === SCHEMA,
    (resource, item) => schemasService.save(resource, item)
  );
  logger.log('Import [2/4]');
  await importService.resources(
    (resource, name) => resource === SCHEMA && name !== SCHEMA,
    (resource, item) => schemasService.create(resource, item)
  );
  logger.log('Import [3/4]');
  const columns = await schemasService.findColumns();
  await importService.resources(
    (resource) => resource !== SCHEMA,
    (resource, item) => schemasService.create(resource, Object.fromEntries(
      Object.entries(item).filter(([k]) => columns[resource].includes(k))
    ))
  );
  logger.log('Import [4/4]');
  await importService.resources(
    (resource) => resource !== SCHEMA,
    (resource, item) => schemasService.update(resource, item)
  );
}
