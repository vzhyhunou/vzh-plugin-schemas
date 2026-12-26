import { ConflictException, NotFoundException } from './schemas.exception';
import SchemasRepository from './schemas.repository';
import { SchemasService } from './schemas.service';

function createRepository({ items = [] } = {}) {
  const repository = {
    getId: jest.fn(({ id } = {}) => id),
    findById: jest.fn(async (id) =>
      items.find(({ id: itemId }) => itemId === id) || null
    ),
    findByIdIn: jest.fn(async (ids) =>
      items.filter(({ id }) => ids.includes(id))
    ),
    save: jest.fn(async (item) => item),
    remove: jest.fn(async (item) => item),
    findAndCount: jest.fn().mockResolvedValue([[], 0]),
    find: jest.fn().mockResolvedValue([]),
    extend: jest.fn((customs) => ({ ...repository, ...customs })),
  };
  return repository;
}

function createService({ repositories = {} } = {}) {
  const dataSourceService = {
    getRepository: jest.fn((resource) => repositories[resource]),
    save: jest.fn(),
    remove: jest.fn(),
  };
  return {
    dataSourceService,
    service: new SchemasService(dataSourceService),
  };
}

describe('SchemasService', () => {
  describe('getRepository', () => {
    it('throws when the resource repository is missing', () => {
      const { service } = createService();

      expect(() => service.getRepository('user')).toThrow(NotFoundException);
    });

    it('extends the schema repository with schema helpers', () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { schema: repository } });

      const extended = service.getRepository('schema');

      expect(repository.extend).toHaveBeenCalledWith(SchemasRepository);
      expect(extended.findField).toBe(SchemasRepository.findField);
    });

    it('returns the repository unchanged for other resources', () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { user: repository } });

      expect(service.getRepository('user')).toBe(repository);
      expect(repository.extend).not.toHaveBeenCalled();
    });
  });

  describe('save', () => {
    it('saves an item through the resource repository', async () => {
      const repository = createRepository();
      const item = { id: 1, name: 'Alice' };
      const { service, dataSourceService } = createService({
        repositories: { user: repository },
      });

      await expect(service.save('user', item)).resolves.toEqual(item);

      expect(repository.save).toHaveBeenCalledWith(item);
      expect(dataSourceService.save).not.toHaveBeenCalled();
    });

    it('registers schema entities before saving a schema', async () => {
      const repository = createRepository();
      const item = {
        id: 'user',
        entities: ["({ name: 'user', columns: {} })"],
      };
      const { service, dataSourceService } = createService({
        repositories: { schema: repository },
      });

      await service.save('schema', item);

      expect(dataSourceService.save).toHaveBeenCalledWith([
        { name: 'user', columns: {} },
      ]);
      expect(repository.save).toHaveBeenCalledWith(item);
    });
  });

  describe('create', () => {
    it('creates an item without checking an absent id', async () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { user: repository } });

      await service.create('user', { name: 'Alice' });

      expect(repository.findById).not.toHaveBeenCalled();
      expect(repository.save).toHaveBeenCalledWith({ name: 'Alice' });
    });

    it('creates an item when the id is not taken', async () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { user: repository } });

      await service.create('user', { id: 1, name: 'Alice' });

      expect(repository.findById).toHaveBeenCalledWith(1);
      expect(repository.save).toHaveBeenCalledWith({ id: 1, name: 'Alice' });
    });

    it('rejects creation with an existing id', async () => {
      const repository = createRepository({
        items: [{ id: 1, name: 'Alice' }],
      });
      const { service } = createService({ repositories: { user: repository } });

      await expect(service.create('user', { id: 1 })).rejects.toThrow(
        ConflictException
      );
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rejects a schema creation with duplicate entity names', async () => {
      const repository = createRepository();
      repository.find.mockResolvedValue([
        { id: 'user', entities: ["({ name: 'user', columns: {} })"] },
      ]);
      const { service } = createService({
        repositories: { schema: repository },
      });
      const item = {
        id: 'user2',
        entities: ["({ name: 'user', columns: {} })"],
      };

      await expect(service.create('schema', item)).rejects.toThrow(
        ConflictException
      );
      expect(repository.save).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('updates an existing item', async () => {
      const repository = createRepository({
        items: [{ id: 1, name: 'Alice' }],
      });
      const { service } = createService({ repositories: { user: repository } });

      await service.update('user', { id: 1, name: 'Bob' });

      expect(repository.save).toHaveBeenCalledWith({ id: 1, name: 'Bob' });
    });

    it('rejects an update of a missing item', async () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { user: repository } });

      await expect(service.update('user', { id: 9 })).rejects.toThrow(
        NotFoundException
      );
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('rebuilds schema entities on update', async () => {
      const repository = createRepository({
        items: [{ id: 'user', entities: ["({ name: 'user', columns: {} })"] }],
      });
      const { service, dataSourceService } = createService({
        repositories: { schema: repository },
      });
      const item = {
        id: 'user',
        entities: ["({ name: 'user2', columns: {} })"],
      };

      await service.update('schema', item);

      expect(dataSourceService.remove).toHaveBeenCalledWith([
        { name: 'user', columns: {} },
      ]);
      expect(dataSourceService.save).toHaveBeenCalledWith([
        { name: 'user2', columns: {} },
      ]);
      expect(repository.save).toHaveBeenCalledWith(item);
    });
  });

  describe('removeById', () => {
    it('removes an existing item by id', async () => {
      const repository = createRepository({ items: [{ id: 1 }] });
      const { service } = createService({ repositories: { user: repository } });

      await service.removeById('user', 1);

      expect(repository.remove).toHaveBeenCalledWith({ id: 1 });
    });

    it('rejects removal of a missing item', async () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { user: repository } });

      await expect(service.removeById('user', 1)).rejects.toThrow(
        NotFoundException
      );
      expect(repository.remove).not.toHaveBeenCalled();
    });

    it('drops schema entities before removing the schema row', async () => {
      const repository = createRepository({
        items: [{ id: 'user', entities: ["({ name: 'user', columns: {} })"] }],
      });
      const { service, dataSourceService } = createService({
        repositories: { schema: repository },
      });

      await service.removeById('schema', 'user');

      expect(dataSourceService.remove).toHaveBeenCalledWith([
        { name: 'user', columns: {} },
      ]);
      expect(repository.remove).toHaveBeenCalledWith({
        id: 'user',
        entities: ["({ name: 'user', columns: {} })"],
      });
    });
  });

  describe('removeByIdIn', () => {
    it('removes items by the id list', async () => {
      const repository = createRepository({
        items: [{ id: 1 }, { id: 2 }],
      });
      const { service } = createService({ repositories: { user: repository } });

      await service.removeByIdIn('user', [1]);

      expect(repository.remove).toHaveBeenCalledWith([{ id: 1 }]);
    });

    it('rejects removal when some ids are missing', async () => {
      const repository = createRepository({ items: [{ id: 1 }] });
      const { service } = createService({ repositories: { user: repository } });

      await expect(service.removeByIdIn('user', [1, 2])).rejects.toThrow(
        NotFoundException
      );
      expect(repository.remove).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns page content and total elements', async () => {
      const repository = createRepository();
      repository.findAndCount.mockResolvedValue([[{ id: 1 }], 1]);
      const { service } = createService({ repositories: { user: repository } });

      await expect(
        service.findAll('user', { page: 0, size: 20, sort: { id: 'asc' } })
      ).resolves.toEqual({ content: [{ id: 1 }], page: { totalElements: 1 } });
      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: {},
        skip: 0,
        take: 20,
        order: { id: 'asc' },
      });
    });

    it('uses filter params as the where condition', async () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { user: repository } });

      await service.findAll('user', {
        page: 1,
        size: 5,
        sort: {},
        name: 'Alice',
        active: 'true',
      });

      expect(repository.findAndCount).toHaveBeenCalledWith({
        where: { name: 'Alice', active: 'true' },
        skip: 5,
        take: 5,
        order: {},
      });
    });
  });

  describe('findEntities', () => {
    it('maps schema ids to their entity names', async () => {
      const repository = createRepository();
      repository.find.mockResolvedValue([
        { id: 'user', entities: ["({ name: 'user', columns: {} })"] },
        { id: 'post', entities: ["({ name: 'post' })"] },
      ]);
      const { service } = createService({
        repositories: { schema: repository },
      });

      await expect(service.findEntities()).resolves.toEqual({
        user: ['user'],
        post: ['post'],
      });
    });
  });

  describe('findById', () => {
    it('returns an existing item', async () => {
      const repository = createRepository({
        items: [{ id: 1, name: 'Alice' }],
      });
      const { service } = createService({ repositories: { user: repository } });

      await expect(service.findById('user', 1)).resolves.toEqual({
        id: 1,
        name: 'Alice',
      });
    });

    it('rejects a missing item', async () => {
      const repository = createRepository();
      const { service } = createService({ repositories: { user: repository } });

      await expect(service.findById('user', 1)).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('findByIdIn', () => {
    it('returns items by the id list', async () => {
      const repository = createRepository({
        items: [{ id: 1 }, { id: 2 }],
      });
      const { service } = createService({ repositories: { user: repository } });

      await expect(service.findByIdIn('user', [1, 3])).resolves.toEqual([
        { id: 1 },
      ]);
      expect(repository.findByIdIn).toHaveBeenCalledWith([1, 3]);
    });
  });

  describe('entities', () => {
    it('evaluates entity definitions from an item', () => {
      const { service } = createService();

      expect(
        service.entities({
          entities: ["({ name: 'user', columns: {} })"],
        })
      ).toEqual([{ name: 'user', columns: {} }]);
    });

    it('evaluates entity definitions from an item list', () => {
      const { service } = createService();

      expect(
        service.entities([
          { entities: ["({ name: 'user' })"] },
          { entities: [] },
        ])
      ).toEqual([{ name: 'user' }]);
    });
  });
});
