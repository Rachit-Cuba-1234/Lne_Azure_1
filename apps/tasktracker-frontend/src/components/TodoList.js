import React from 'react';

const TodoList = ({ todos, onToggleTodo, onDeleteTodo }) => (
  <ul className="todo-list" data-testid="todo-list">
    {todos.map(todo => (
      <li key={todo.id}>
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => onToggleTodo(todo.id, !todo.completed)}
        />
        <span style={{ textDecoration: todo.completed ? 'line-through' : 'none' }}>{todo.title}</span>
        <button onClick={() => onDeleteTodo(todo.id)}>Delete</button>
      </li>
    ))}
  </ul>
);

export default TodoList;
