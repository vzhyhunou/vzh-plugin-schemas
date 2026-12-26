import SchemasRepository from './schemas.repository';

describe('SchemasRepository', () => {
  it('selects the requested field and the primary column', async () => {
    const repository = {
      find: jest.fn().mockResolvedValue([{ id: 'user' }]),
    };

    await SchemasRepository.findField.call(repository, 'entities');

    expect(repository.find).toHaveBeenCalledWith({
      loadEagerRelations: false,
      select: { id: true, entities: true },
    });
  });

  it('selects several requested fields', async () => {
    const repository = {
      find: jest.fn().mockResolvedValue([]),
    };

    await SchemasRepository.findField.call(repository, 'entities', 'name');

    expect(repository.find).toHaveBeenCalledWith({
      loadEagerRelations: false,
      select: { id: true, entities: true, name: true },
    });
  });
});
