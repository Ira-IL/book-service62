import {Author, Book, Publisher} from "../model/index.js";
import {sequelize} from "../config/database.js";

export const addBook = async (req, res) => {
    const t = await sequelize.transaction({readOnly: true});
    try {
        const {isbn, title, authors, publisher} = req.body;
        const existingBook = await Book.findByPk(isbn, {transaction: t});
        if (existingBook) {
            await t.rollback();
            return res.status(409).json({error: `Book with ISBN ${isbn} already exists`});
        }
        // Create or find the publisher;
        if (!await Publisher.findByPk(publisher, {transaction: t})) {
            await Publisher.create({publisher_name: publisher}, {transaction: t});
        }
        // Process the authors
        const authorRecords = [];
        for (const author of authors) {
            let authorRecord = await Author.findByPk(author.name, {transaction: t});
            if (!authorRecord) {
                authorRecord = await Author.create({
                    name: author.name,
                    birth_date: new Date(author.birthDate)
                }, {transaction: t});
            }
            authorRecords.push(authorRecord);
        }
        // Create a new Book

        const book = await Book.create({isbn, title, publisher}, {transaction: t});
        await book.setAuthors(authorRecords, {transaction: t});
        await t.commit();
        return res.status(201).json({message: `Book with ISBN ${isbn} added successfully`});
    } catch (error) {
        await t.rollback();
        console.log(`Error adding book`, error);
        return res.status(500).send({
            error: error.message,
            message: 'Failed to add book'
        });
    }
}

export const findBookByIsbn = async (req, res) => {
    const book = await Book.findByPk(req.params.isbn, {
        include: [
            {
                model: Author,
                as: 'authors',
                attributes: {
                    include: ['name', [sequelize.col('birth_date'), 'birthDate']],
                    exclude: ['birth_date']
                },
                through: {
                    attributes: []
                }
            }
        ]
    });
    if (book) {
        // const result = {
        //     isbn: book.isbn,
        //     title: book.title,
        //     publisher: book.publisher,
        //     authors: (await book.getAuthors()).map(author => ({
        //         name: author.name,
        //         birthDate: author.birth_date
        //     }))
        // }
        return res.json(book);
    } else {
        return res.status(404).send({error: `Book with isbn ${req.params.isbn} not found`});
    }
}

export const removeBook = async (req, res) => {
    const t = await sequelize.transaction({readOnly: true});
   try {
       const book = await Book.findByPk(req.params.isbn, {
           include: [
               {
                   model: Author,
                   as: 'authors',
                   attributes: {
                       include: ['name', [sequelize.col('birth_date'), 'birthDate']],
                       exclude: ['birth_date']
                   },
                   through: {
                       attributes: []
                   }
               }
           ], transaction: t
       });
       if (book) {
           await book.destroy({transaction: t});
           await t.commit();
           return res.json(book);
       } else {
           await t.rollback();
           return res.status(404).send({error: `Book with isbn ${req.params.isbn} not found`});
       }
   } catch (e) {
       await t.rollback();
       console.log(`Error removing book`, e);
       return res.status(500).send({
           error: e.message,
           message: 'Failed to delete book'
       });
   }
}

export const updateBookTitle = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const book = await Book.findByPk(req.params.isbn, {
            include: [
                {
                    model: Author,
                    as: 'authors',
                    attributes: {
                        include: ['name', [sequelize.col('birth_date'), 'birthDate']],
                        exclude: ['birth_date']
                    },
                    through: {
                        attributes: []
                    }
                }
            ], transaction: t
        });
        if (book) {
            book.title = req.params.title;
            await book.save({transaction: t});
            await t.commit();
            return res.json(book);
        } else {
            await t.rollback();
            return res.status(404).send({error: `Book with isbn ${req.params.isbn} not found`});
        }
    } catch (e) {
        await t.rollback();
        console.log(`Error updating book`, e);
        return res.status(500).send({
            error: e.message,
            message: 'Failed to update book'
        });
    }
}

export const findBooksByAuthor = async (req, res) => {
    try {
        const books = await Book.findAll({
            include: [
                {
                    model: Author,
                    as: 'authors',
                    where: {
                        name: req.params.author
                    },
                    attributes: [
                        'name',
                        ['birth_date', 'birthDate']
                    ],
                    through: {
                        attributes: []
                    }
                }
            ]
        });
        return res.json(books);

    } catch (e) {
        console.log('Error finding books by author', e);

        return res.status(500).send({
            error: e.message,
            message: 'Failed to find books'
        });
    }
}

export const findBooksByPublisher = async (req, res) => {
    try {
        const books = await Book.findAll({
            where: {
                publisher: req.params.publisher
            },
            include: [
                {
                    model: Author,
                    as: 'authors',
                    attributes: {
                        include: ['name', [sequelize.col('birth_date'), 'birthDate']],
                        exclude: ['birth_date']
                    },
                    through: {
                        attributes: []
                    }
                }
            ]
        });
        return res.json(books);
    } catch (e) {
        console.log('Error finding books by publisher', e);
        return res.status(500).send({
            error: e.message,
            message: 'Failed to find books'
        })
    }
}