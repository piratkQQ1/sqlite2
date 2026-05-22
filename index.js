const { Sequelize, DataTypes, Op } = require('sequelize');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: 'database.sqlite'
});

async function main() {
  try {
    await sequelize.authenticate();
    console.log('Подключение к БД установлено');

    // Модель Player
    const Player = sequelize.define('Player', {
      nickname: {
        type: DataTypes.STRING,
        allowNull: false
      },
      experience: {
        type: DataTypes.INTEGER,
        defaultValue: 0
      },
      isOnline: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
      }
    });

    await sequelize.sync({ force: true });
    console.log('Таблица игроков создана');

    // Создание игроков
    await Player.bulkCreate([
      { nickname: "Лучник69", experience: 120, isOnline: true },
      { nickname: "МагЛев", experience: 45, isOnline: false },
      { nickname: "Танк_2000", experience: 300, isOnline: true }
    ]);
    console.log('Игроки созданы');

    // Задание 1
    const Item = sequelize.define('Item', {
      name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      durability: {
        type: DataTypes.INTEGER,
        defaultValue: 100
      }
    });

    Player.hasMany(Item);
    Item.belongsTo(Player);

    await sequelize.sync();
    console.log('Таблица предметов создана');

    const tank = await Player.findOne({ where: { nickname: 'Танк_2000' } });
    if (tank) {
      await Item.create({
        name: 'Волшебный меч',
        durability: 100,
        playerId: tank.id
      });
      console.log('Создан предмет "Волшебный меч" для Танк_2000');
    }

    // Задание 2
    const playerWithItems = await Player.findOne({
      where: { nickname: 'Танк_2000' },
      include: Item
    });

    console.log(`\nИгрок: ${playerWithItems.nickname} (опыт ${playerWithItems.experience})`);
    console.log('Его вещи:');
    if (playerWithItems.Items && playerWithItems.Items.length > 0) {
      playerWithItems.Items.forEach(item => {
        console.log(`- ${item.name} (прочность ${item.durability})`);
      });
    } else {
      console.log('Инвентарь пуст');
    }

    // Задание 3
    const [affectedCount] = await Player.update(
      { experience: sequelize.literal('experience - 20') },
      { where: { experience: { [Op.gt]: 100 } } }
    );

    console.log(`\nРейд завершён. Ослаблены игроки с опытом выше 100 (${affectedCount} чел.)`);

    const strongPlayers = await Player.findAll({
      where: { experience: { [Op.gt]: 80 } },
      order: [['experience', 'DESC']]
    });

    console.log('\nИгроки с опытом выше 80:');
    strongPlayers.forEach(p => {
      console.log(`- ${p.nickname}: ${p.experience} опыта`);
    });

    // Задание 4
    async function transferItem(fromNickname, toNickname, itemName) {
      const fromPlayer = await Player.findOne({ where: { nickname: fromNickname } });
      const toPlayer = await Player.findOne({ where: { nickname: toNickname } });

      if (!fromPlayer) {
        console.log(`Игрок ${fromNickname} не найден`);
        return;
      }
      if (!toPlayer) {
        console.log(`Игрок ${toNickname} не найден`);
        return;
      }

      const item = await Item.findOne({
        where: {
          name: itemName,
          playerId: fromPlayer.id
        }
      });

      if (!item) {
        console.log(`Предмет "${itemName}" не найден у игрока ${fromNickname}`);
        return;
      }

      item.playerId = toPlayer.id;
      await item.save();

      console.log(`"${itemName}" передан от ${fromNickname} к ${toNickname}`);
    }

    console.log('\n--- Проверка передачи предмета ---');
    await transferItem('Танк_2000', 'Лучник69', 'Волшебный меч');

    const archerWithItems = await Player.findOne({
      where: { nickname: 'Лучник69' },
      include: Item
    });

    console.log(`\nИнвентарь Лучник69 после передачи:`);
    if (archerWithItems.Items && archerWithItems.Items.length > 0) {
      archerWithItems.Items.forEach(item => {
        console.log(`- ${item.name} (прочность ${item.durability})`);
      });
    } else {
      console.log('Инвентарь пуст');
    }

  } catch (error) {
    console.error('Ошибка:', error);
  } finally {
    await sequelize.close();
  }
}

main();