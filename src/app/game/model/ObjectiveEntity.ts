import { Action } from 'src/app/game/model/data/Action';
import { ConditionName, EntityCondition, GameEntityConditionModel } from 'src/app/game/model/data/Condition';
import { Entity, EntityValueFunction } from 'src/app/game/model/Entity';
import { ObjectiveContainer } from 'src/app/game/model/ObjectiveContainer';

export class ObjectiveEntity implements Entity {
  uuid: string;
  marker: string = '';
  dead: boolean = false;
  dormant: boolean = false;
  revealed: boolean = false;

  // from entity
  active: boolean = false;
  off: boolean = false;
  level: number = -1;
  health: number;
  maxHealth: number;
  entityConditions: EntityCondition[] = [];
  immunities: ConditionName[] = [];
  number: number;
  markers: string[] = [];
  tags: string[] = [];
  extraActions: Action[] = [];
  extraActionsPersistent: Action[] = [];

  constructor(uuid: string, number: number, objective: ObjectiveContainer, marker: string | undefined) {
    this.uuid = uuid;
    this.number = number;
    this.marker = marker || '';
    this.maxHealth = EntityValueFunction(objective.health);
    this.health = this.maxHealth;
  }

  toModel(): GameObjectiveEntityModel {
    return new GameObjectiveEntityModel(
      this.uuid,
      this.number,
      this.marker,
      this.dead,
      this.active,
      this.dormant,
      this.health,
      this.maxHealth,
      this.entityConditions.filter((condition) => !condition.temporary).map((condition) => condition.toModel()),
      this.immunities,
      this.markers,
      this.tags || [],
      this.extraActions,
      this.extraActionsPersistent
    );
  }

  fromModel(model: GameObjectiveEntityModel) {
    this.number = model.number;
    this.marker = model.marker;
    this.dead = model.dead;
    this.active = model.active;
    this.dormant = model.dormant;
    this.health = model.health;
    this.maxHealth = model.maxHealth;
    this.entityConditions = [];
    if (model.entityConditions) {
      this.entityConditions = model.entityConditions.map((gecm) => {
        const condition = new EntityCondition(gecm.name, gecm.value);
        condition.fromModel(gecm);
        return condition;
      });
    }
    this.immunities = model.immunities || [];
    this.markers = model.markers || [];
    this.tags = model.tags || [];

    this.extraActions = (model.extraActions || []).map((value) => JSON.parse(value) as Action);
    this.extraActionsPersistent = (model.extraActionsPersistent || []).map((value) => JSON.parse(value) as Action);
  }
}

export class GameObjectiveEntityModel {
  uuid: string;
  number: number;
  marker: string;
  dead: boolean;
  active: boolean;
  dormant: boolean;
  health: number;
  maxHealth: number;
  entityConditions: GameEntityConditionModel[];
  immunities: ConditionName[];
  markers: string[];
  tags: string[];
  extraActions: string[];
  extraActionsPersistent: string[];

  constructor(
    uuid: string,
    number: number,
    marker: string,
    dead: boolean,
    active: boolean,
    dormant: boolean,
    health: number,
    maxHealth: number,
    entityConditions: GameEntityConditionModel[],
    immunities: ConditionName[],
    markers: string[],
    tags: string[],
    extraActions: Action[],
    extraActionsPersistent: Action[]
  ) {
    this.uuid = uuid;
    this.number = number;
    this.marker = marker;
    this.dead = dead;
    this.active = active;
    this.dormant = dormant;
    this.health = health;
    this.maxHealth = maxHealth;
    this.entityConditions = JSON.parse(JSON.stringify(entityConditions));
    this.immunities = JSON.parse(JSON.stringify(immunities));
    this.markers = JSON.parse(JSON.stringify(markers));
    this.tags = JSON.parse(JSON.stringify(tags));
    this.extraActions = extraActions.map((action) => JSON.stringify(action));
    this.extraActionsPersistent = extraActionsPersistent.map((action) => JSON.stringify(action));
  }
}
