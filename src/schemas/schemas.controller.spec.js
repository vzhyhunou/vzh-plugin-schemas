import { SchemasController } from './schemas.controller';

function createController() {
  const schemasService = {
    create: jest.fn(),
    update: jest.fn(),
    removeById: jest.fn(),
    removeByIdIn: jest.fn(),
    findAll: jest.fn(),
    findByIdIn: jest.fn(),
    findById: jest.fn(),
  };
  return {
    controller: new SchemasController(schemasService),
    schemasService,
  };
}

describe('SchemasController', () => {
  it('creates an item from the request body dto', () => {
    const { controller, schemasService } = createController();

    controller.create('user', { dto: { name: 'Alice' } });

    expect(schemasService.create).toHaveBeenCalledWith('user', {
      name: 'Alice',
    });
  });

  it('updates an item from the request body dto', () => {
    const { controller, schemasService } = createController();

    controller.update('user', { dto: { id: 1, name: 'Bob' } });

    expect(schemasService.update).toHaveBeenCalledWith('user', {
      id: 1,
      name: 'Bob',
    });
  });

  it('removes an item by id', () => {
    const { controller, schemasService } = createController();

    controller.removeById('user', '1');

    expect(schemasService.removeById).toHaveBeenCalledWith('user', '1');
  });

  it('removes items by the id list', () => {
    const { controller, schemasService } = createController();

    controller.removeByIdIn('user', { ids: ['1', '2'] });

    expect(schemasService.removeByIdIn).toHaveBeenCalledWith('user', ['1', '2']);
  });

  it('returns items by the id list when ids are provided', () => {
    const { controller, schemasService } = createController();

    controller.findAll('user', {
      ids: ['1'],
      page: 0,
      size: 20,
      sort: {},
      parse: [],
    });

    expect(schemasService.findByIdIn).toHaveBeenCalledWith('user', ['1']);
    expect(schemasService.findAll).not.toHaveBeenCalled();
  });

  it('lists items when ids are not provided', () => {
    const { controller, schemasService } = createController();
    const params = {
      ids: [],
      page: 0,
      size: 20,
      sort: {},
      parse: [],
      name: 'Alice',
    };

    controller.findAll('user', params);

    expect(schemasService.findAll).toHaveBeenCalledWith('user', {
      page: 0,
      size: 20,
      sort: {},
      parse: [],
      name: 'Alice',
    });
    expect(schemasService.findByIdIn).not.toHaveBeenCalled();
  });

  it('returns an item by id', () => {
    const { controller, schemasService } = createController();

    controller.findById('user', '1');

    expect(schemasService.findById).toHaveBeenCalledWith('user', '1');
  });
});
